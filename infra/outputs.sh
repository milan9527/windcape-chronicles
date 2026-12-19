stack_outputs() {
  aws cloudformation describe-stacks --stack-name "$1" --query 'Stacks[0].Outputs' --output json |
    python3 -c 'import json,sys,shlex
for p in json.load(sys.stdin):
    print("export "+p["OutputKey"]+"="+shlex.quote(p["OutputValue"]))'
}
