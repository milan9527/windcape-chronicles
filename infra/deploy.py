"""Deploy straight through the AWS APIs, without CloudFormation.

Mirrors base.yml, service.yml and edge.yml, except that tasks have no public IP
and reach AWS through the VPC endpoints already present in the default VPC. This
also works where VPC Block Public Access is on. Safe to rerun: resource IDs are
kept in infra/state.json and reused.

    python3 infra/deploy.py            everything
    python3 infra/deploy.py service    backend image and ECS service only
    python3 infra/deploy.py site       static files only
"""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time

import boto3
from botocore.exceptions import ClientError

NAME = "windcape"
REGION = os.environ.get("AWS_REGION", "us-east-1")
ZONES = [REGION + "a", REGION + "b"]
ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / "infra/state.json"
TAGS = {"Project": NAME}
UPPER = [{"Key": k, "Value": v} for k, v in TAGS.items()]
LOWER = [{"key": k, "value": v} for k, v in TAGS.items()]

session = boto3.Session(region_name=REGION)
aws = session.client
ec2, ecs, iam, s3 = aws("ec2"), aws("ecs"), aws("iam"), aws("s3")
api, cdn, sd = aws("apigatewayv2"), aws("cloudfront"), aws("servicediscovery")
account = aws("sts").get_caller_identity()["Account"]
state = json.loads(STATE.read_text()) if STATE.exists() else {}
if state.setdefault("Account", account) != account or state.setdefault("Region", REGION) != REGION:
    sys.exit("infra/state.json belongs to another account or region")

lock = threading.Lock()


def once(key, create):
    if key not in state:
        value = create()
        with lock:
            state[key] = value
            STATE.write_text(json.dumps(state, indent=2) + "\n")
        print("created", key, state[key], flush=True)
    return state[key]


def wait(what, ready, timeout=900):
    print("waiting for", what, flush=True)
    end = time.time() + timeout
    while not ready():
        if time.time() > end:
            raise TimeoutError(what)
        time.sleep(5)


def named(kind, suffix):
    return [{"ResourceType": kind,
             "Tags": UPPER + [{"Key": "Name", "Value": NAME + suffix}]}]


def check_endpoints(vpc, chosen):
    """Tasks have no internet access, so every service they call needs an endpoint."""
    found = ec2.describe_vpc_endpoints(Filters=[
        {"Name": "vpc-id", "Values": [vpc]}, {"Name": "vpc-endpoint-state", "Values": ["available"]},
    ])["VpcEndpoints"]
    tables = ec2.describe_route_tables(Filters=[{"Name": "vpc-id", "Values": [vpc]}])["RouteTables"]
    main = next(t["RouteTableId"] for t in tables if any(a["Main"] for a in t["Associations"]))
    routed = {a["SubnetId"]: t["RouteTableId"] for t in tables
              for a in t["Associations"] if "SubnetId" in a}
    needed = {routed.get(subnet, main) for subnet in chosen}
    missing = []
    for name in ["ecr.api", "ecr.dkr", "secretsmanager", "logs", "s3", "dynamodb"]:
        same = [e for e in found if e.get("ServiceName") == f"com.amazonaws.{REGION}.{name}"]
        covered = {table for e in same for table in e.get("RouteTableIds", [])}
        if not any(e.get("PrivateDnsEnabled") for e in same) and not needed <= covered:
            missing.append(name)
    if missing:
        sys.exit("The default VPC has no usable endpoint for: " + ", ".join(missing))


def network():
    vpc = once("Vpc", lambda: ec2.describe_vpcs(
        Filters=[{"Name": "is-default", "Values": ["true"]}])["Vpcs"][0]["VpcId"])
    for i, zone in enumerate(ZONES):
        once(f"Subnet{i}", lambda: ec2.describe_subnets(Filters=[
            {"Name": "vpc-id", "Values": [vpc]}, {"Name": "default-for-az", "Values": ["true"]},
            {"Name": "availability-zone", "Values": [zone]}])["Subnets"][0]["SubnetId"])
    check_endpoints(vpc, subnets())
    link = once("GatewaySG", lambda: ec2.create_security_group(
        GroupName=NAME + "-link", Description="API Gateway VPC link", VpcId=vpc,
        TagSpecifications=named("security-group", "-link"))["GroupId"])
    task = once("TaskSG", lambda: ec2.create_security_group(
        GroupName=NAME + "-task", Description="Only accept game requests from VPC link", VpcId=vpc,
        TagSpecifications=named("security-group", "-task"))["GroupId"])
    once("TaskIngress", lambda: ec2.authorize_security_group_ingress(
        GroupId=task, IpPermissions=[{"IpProtocol": "tcp", "FromPort": 8080, "ToPort": 8080,
                                     "UserIdGroupPairs": [{"GroupId": link}]}])["Return"])


def subnets():
    return [state[f"Subnet{i}"] for i in range(len(ZONES))]


def role(key, suffix, statement, managed=None):
    name = NAME + suffix
    trust = {"Version": "2012-10-17", "Statement": [{
        "Effect": "Allow", "Principal": {"Service": "ecs-tasks.amazonaws.com"},
        "Action": "sts:AssumeRole"}]}
    once(key, lambda: iam.create_role(RoleName=name, Tags=UPPER,
         AssumeRolePolicyDocument=json.dumps(trust))["Role"]["Arn"])
    if managed:
        iam.attach_role_policy(RoleName=name, PolicyArn=managed)
    iam.put_role_policy(RoleName=name, PolicyName="app", PolicyDocument=json.dumps(
        {"Version": "2012-10-17", "Statement": [dict(statement, Effect="Allow")]}))


def create_bucket():
    name = f"{NAME}-site-{account}-{REGION}"
    where = {} if REGION == "us-east-1" else {
        "CreateBucketConfiguration": {"LocationConstraint": REGION}}
    s3.create_bucket(Bucket=name, ObjectOwnership="BucketOwnerEnforced", **where)
    return name


def base():
    network()
    bucket = once("Bucket", create_bucket)
    s3.put_public_access_block(Bucket=bucket, PublicAccessBlockConfiguration=dict.fromkeys(
        ["BlockPublicAcls", "IgnorePublicAcls", "BlockPublicPolicy", "RestrictPublicBuckets"], True))
    s3.put_bucket_tagging(Bucket=bucket, Tagging={"TagSet": UPPER})

    ecr = aws("ecr")
    once("Repository", lambda: ecr.create_repository(
        repositoryName=NAME, imageTagMutability="IMMUTABLE", tags=UPPER)["repository"]["repositoryUri"])
    ecr.put_lifecycle_policy(repositoryName=NAME, lifecyclePolicyText=json.dumps({"rules": [{
        "rulePriority": 1, "description": "Keep ten most recent images",
        "selection": {"tagStatus": "any", "countType": "imageCountMoreThan", "countNumber": 10},
        "action": {"type": "expire"}}]}))

    db = aws("dynamodb")
    table = once("Table", lambda: db.create_table(
        TableName=NAME + "-progress", BillingMode="PAY_PER_REQUEST", Tags=UPPER,
        DeletionProtectionEnabled=True,
        AttributeDefinitions=[{"AttributeName": "player", "AttributeType": "S"}],
        KeySchema=[{"AttributeName": "player", "KeyType": "HASH"}])["TableDescription"]["TableName"])
    db.get_waiter("table_exists").wait(TableName=table)
    once("TableTtl", lambda: db.update_time_to_live(TableName=table, TimeToLiveSpecification={
        "Enabled": True, "AttributeName": "expires"})["TimeToLiveSpecification"]["Enabled"])

    secrets = aws("secretsmanager")
    key = once("KeyArn", lambda: secrets.create_secret(
        Name=NAME + "/origin-key", Tags=UPPER, SecretString=secrets.get_random_password(
            PasswordLength=48, ExcludePunctuation=True)["RandomPassword"])["ARN"])
    logs = aws("logs")
    once("Logs", lambda: logs.create_log_group(
        logGroupName="/ecs/" + NAME, tags=TAGS) and "/ecs/" + NAME)
    logs.put_retention_policy(logGroupName=state["Logs"], retentionInDays=14)

    role("ExecutionRole", "-execution",
         {"Action": "secretsmanager:GetSecretValue", "Resource": key},
         "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy")
    role("TaskRole", "-task", {"Action": ["dynamodb:GetItem", "dynamodb:PutItem"],
         "Resource": f"arn:aws:dynamodb:{REGION}:{account}:table/{table}"})
    once("Cluster", lambda: ecs.create_cluster(
        clusterName=NAME, tags=LOWER)["cluster"]["clusterName"])

    link = once("Link", lambda: api.create_vpc_link(
        Name=NAME, SubnetIds=subnets(), SecurityGroupIds=[state["GatewaySG"]], Tags=TAGS)["VpcLinkId"])
    operation = once("NamespaceOperation", lambda: sd.create_private_dns_namespace(
        Name=NAME + "-app.internal", Vpc=state["Vpc"], Tags=UPPER)["OperationId"])

    def namespace():
        op = sd.get_operation(OperationId=operation)["Operation"]
        if op["Status"] == "FAIL":
            raise RuntimeError(op["ErrorMessage"])
        return op["Status"] == "SUCCESS" and op["Targets"]["NAMESPACE"]
    if "Namespace" not in state:
        wait("Cloud Map namespace", namespace)
        once("Namespace", namespace)
    once("Discovery", lambda: sd.create_service(
        Name="saves", Tags=UPPER, HealthCheckCustomConfig={"FailureThreshold": 1},
        DnsConfig={"NamespaceId": state["Namespace"], "RoutingPolicy": "MULTIVALUE",
                   "DnsRecords": [{"Type": "SRV", "TTL": 10}]})["Service"]["Arn"])

    def linked():
        found = api.get_vpc_link(VpcLinkId=link)
        if found["VpcLinkStatus"] == "FAILED":
            raise RuntimeError(found.get("VpcLinkStatusMessage"))
        return found["VpcLinkStatus"] == "AVAILABLE"
    wait("VPC link", linked)


def build():
    repo = state["Repository"]
    digest = hashlib.sha256()
    for name in ["app.py", "Dockerfile", "requirements.txt"]:
        digest.update((ROOT / "backend" / name).read_bytes())
    tag = digest.hexdigest()[:16]
    image = f"{repo}:{tag}"
    try:
        aws("ecr").describe_images(repositoryName=NAME, imageIds=[{"imageTag": tag}])
        return image
    except ClientError as error:
        if error.response["Error"]["Code"] != "ImageNotFoundException":
            raise
    config = tempfile.mkdtemp()
    docker = ["sudo", "docker", "--config", config]
    try:
        password = subprocess.check_output(["aws", "ecr", "get-login-password", "--region", REGION])
        subprocess.run(docker + ["login", "--username", "AWS", "--password-stdin", repo.split("/")[0]],
                       input=password, check=True)
        subprocess.run(docker + ["build", "--platform", "linux/arm64", "-t", image,
                                 str(ROOT / "backend")], check=True)
        subprocess.run(docker + ["push", image], check=True)
    finally:
        subprocess.run(["sudo", "rm", "-rf", "--", config], check=True)
    return image


def service():
    probe = "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health',timeout=2)"
    task = ecs.register_task_definition(
        family=NAME, cpu="256", memory="512", networkMode="awsvpc", tags=LOWER,
        requiresCompatibilities=["FARGATE"],
        runtimePlatform={"operatingSystemFamily": "LINUX", "cpuArchitecture": "ARM64"},
        executionRoleArn=state["ExecutionRole"], taskRoleArn=state["TaskRole"],
        containerDefinitions=[{
            "name": "app", "image": build(), "essential": True,
            "portMappings": [{"containerPort": 8080}],
            "environment": [{"name": "TABLE", "value": state["Table"]}],
            "secrets": [{"name": "ORIGIN_KEY", "valueFrom": state["KeyArn"]}],
            "logConfiguration": {"logDriver": "awslogs", "options": {
                "awslogs-group": state["Logs"], "awslogs-region": REGION,
                "awslogs-stream-prefix": "saves"}},
            "healthCheck": {"command": ["CMD", "python", "-c", probe], "interval": 15,
                            "timeout": 4, "startPeriod": 15, "retries": 3},
        }])["taskDefinition"]["taskDefinitionArn"]
    network = {"awsvpcConfiguration": {"assignPublicIp": "DISABLED", "subnets": subnets(),
                                       "securityGroups": [state["TaskSG"]]}}
    if "Service" in state:
        ecs.update_service(cluster=state["Cluster"], service=state["Service"],
                           taskDefinition=task, networkConfiguration=network)
    once("Service", lambda: ecs.create_service(
        cluster=state["Cluster"], serviceName=NAME + "-app", taskDefinition=task, desiredCount=1,
        launchType="FARGATE", tags=LOWER, propagateTags="SERVICE",
        deploymentConfiguration={"deploymentCircuitBreaker": {"enable": True, "rollback": True}},
        serviceRegistries=[{"registryArn": state["Discovery"], "port": 8080}],
        networkConfiguration=network)["service"]["serviceName"])

    def stable():
        found = ecs.describe_services(cluster=state["Cluster"], services=[state["Service"]])["services"][0]
        latest = next(d for d in found["deployments"] if d["status"] == "PRIMARY")
        if latest["taskDefinition"] != task or latest.get("rolloutState") == "FAILED":
            raise RuntimeError("ECS rollout failed: " + found["events"][0]["message"])
        return latest.get("rolloutState") == "COMPLETED"
    wait("ECS service", stable)


def sync():
    target = f"s3://{state['Bucket']}/"
    run = lambda *args: subprocess.run(["aws", "s3", *args, "--only-show-errors", "--region", REGION],
                                       cwd=ROOT, check=True)
    run("sync", "frontend/downloads/", target + "downloads/", "--exclude", "*", "--include", "*.apk",
        "--content-type", "application/vnd.android.package-archive", "--content-disposition", "attachment",
        "--cache-control", "public,max-age=31536000,immutable")
    run("sync", "frontend/", target, "--exclude", "index.html", "--exclude", "downloads/*.apk",
        "--cache-control", "public,max-age=0,s-maxage=300,must-revalidate")
    run("cp", "frontend/index.html", target + "index.html",
        "--cache-control", "public,max-age=0,must-revalidate")
    if "Distribution" in state:
        cdn.create_invalidation(DistributionId=state["Distribution"], InvalidationBatch={
            "CallerReference": str(time.time_ns()), "Paths": {"Quantity": 1, "Items": ["/*"]}})


def distribution():
    key = aws("secretsmanager").get_secret_value(SecretId=state["KeyArn"])["SecretString"]
    listed = lambda *items: {"Quantity": len(items), "Items": list(items)}
    methods = lambda *items: dict(listed(*items), CachedMethods=listed("GET", "HEAD"))
    config = {
        "CallerReference": f"{NAME}-{state['Bucket']}", "Comment": NAME, "Enabled": True,
        "IsIPV6Enabled": True, "DefaultRootObject": "index.html", "HttpVersion": "http2and3",
        "Origins": listed(
            {"Id": "Site", "DomainName": f"{state['Bucket']}.s3.{REGION}.amazonaws.com",
             "OriginAccessControlId": state["Access"], "S3OriginConfig": {"OriginAccessIdentity": ""}},
            {"Id": "Api", "DomainName": f"{state['Api']}.execute-api.{REGION}.amazonaws.com",
             "CustomHeaders": listed({"HeaderName": "X-Origin-Key", "HeaderValue": key}),
             "CustomOriginConfig": {"HTTPPort": 80, "HTTPSPort": 443,
                                    "OriginProtocolPolicy": "https-only",
                                    "OriginSslProtocols": listed("TLSv1.2")}}),
        # Managed policies: CachingOptimized, SecurityHeaders, CachingDisabled, AllViewerExceptHostHeader.
        "DefaultCacheBehavior": {
            "TargetOriginId": "Site", "ViewerProtocolPolicy": "redirect-to-https", "Compress": True,
            "AllowedMethods": methods("GET", "HEAD"),
            "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
            "ResponseHeadersPolicyId": "67f7725c-6f97-4210-82d7-5512b31e9d03"},
        "CacheBehaviors": listed({
            "PathPattern": "/api/*", "TargetOriginId": "Api", "ViewerProtocolPolicy": "https-only",
            "Compress": False,
            "AllowedMethods": methods("GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"),
            "CachePolicyId": "4135ea2d-6df8-44a3-9df3-4b5a84be39ad",
            "OriginRequestPolicyId": "b689b0a8-53d0-40ab-baf2-68738e2966ac"}),
    }
    return cdn.create_distribution_with_tags(DistributionConfigWithTags={
        "DistributionConfig": config, "Tags": {"Items": UPPER}})["Distribution"]["Id"]


def edge():
    gateway = once("Api", lambda: api.create_api(Name=NAME, ProtocolType="HTTP", Tags=TAGS)["ApiId"])
    forward = once("Integration", lambda: api.create_integration(
        ApiId=gateway, IntegrationType="HTTP_PROXY", IntegrationMethod="ANY",
        IntegrationUri=state["Discovery"], ConnectionType="VPC_LINK", ConnectionId=state["Link"],
        PayloadFormatVersion="1.0", TimeoutInMillis=10000,
        RequestParameters={"overwrite:path": "$request.path"})["IntegrationId"])
    api.update_integration(ApiId=gateway, IntegrationId=forward, ConnectionId=state["Link"],
                           IntegrationUri=state["Discovery"])
    once("Route", lambda: api.create_route(
        ApiId=gateway, RouteKey="ANY /api/{proxy+}", Target="integrations/" + forward)["RouteId"])
    once("Stage", lambda: api.create_stage(
        ApiId=gateway, StageName="$default", AutoDeploy=True, Tags=TAGS,
        DefaultRouteSettings={"ThrottlingBurstLimit": 60, "ThrottlingRateLimit": 30})["StageName"])
    once("Access", lambda: cdn.create_origin_access_control(OriginAccessControlConfig={
        "Name": NAME + "-site", "OriginAccessControlOriginType": "s3", "SigningBehavior": "always",
        "SigningProtocol": "sigv4"})["OriginAccessControl"]["Id"])
    dist = once("Distribution", distribution)
    s3.put_bucket_policy(Bucket=state["Bucket"], Policy=json.dumps({
        "Version": "2012-10-17", "Statement": [{
            "Effect": "Allow", "Principal": {"Service": "cloudfront.amazonaws.com"},
            "Action": "s3:GetObject", "Resource": f"arn:aws:s3:::{state['Bucket']}/*",
            "Condition": {"StringEquals": {
                "AWS:SourceArn": f"arn:aws:cloudfront::{account}:distribution/{dist}"}}}]}))
    once("Url", lambda: "https://" + cdn.get_distribution(Id=dist)["Distribution"]["DomainName"] + "/")
    wait("CloudFront", lambda: cdn.get_distribution(Id=dist)["Distribution"]["Status"] == "Deployed", 1800)


if __name__ == "__main__":
    steps = {"service": [service], "site": [sync]}
    if len(sys.argv) > 2 or (len(sys.argv) == 2 and sys.argv[1] not in steps):
        sys.exit(__doc__)
    if len(sys.argv) == 1:
        base()
    with ThreadPoolExecutor() as pool:
        for job in [pool.submit(step) for step in
                    (steps[sys.argv[1]] if len(sys.argv) == 2 else [service, sync, edge])]:
            job.result()
    print("done", state.get("Url", ""))
