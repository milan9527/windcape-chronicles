FROM public.ecr.aws/docker/library/python:3.13-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
USER 10001:10001
EXPOSE 8080
CMD ["gunicorn","--no-control-socket","-b","0.0.0.0:8080","--workers","1","--threads","4","app:app"]
