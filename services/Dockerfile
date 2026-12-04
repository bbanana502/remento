# 서비스 6개가 같은 이미지를 쓰고, SERVICE 값으로 어떤 서비스를 띄울지 고른다.
FROM python:3.12-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY common /srv/common
COPY user /srv/user
COPY content /srv/content
COPY cpti /srv/cpti
COPY recommendation /srv/recommendation
COPY ai /srv/ai
COPY gateway /srv/gateway
ENV PYTHONPATH=/srv/common PYTHONUNBUFFERED=1
ARG SERVICE
ENV SERVICE=${SERVICE} PORT=8000
CMD ["sh", "-c", "cd /srv/$SERVICE && exec uvicorn app.main:app --host 0.0.0.0 --port $PORT"]
