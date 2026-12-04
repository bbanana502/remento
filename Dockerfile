# Render 배포용: 서비스 5개 + 게이트웨이를 한 컨테이너 · 한 프로세스로 실행 (services/allinone.py)
# 계획서 구조 그대로 6개 컨테이너로 띄우려면 docker-compose.yml 을 쓰면 된다.
FROM python:3.12-slim
WORKDIR /srv
COPY services/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY services /srv/services
ENV PYTHONUNBUFFERED=1 PORT=8000
EXPOSE 8000
CMD ["python", "services/allinone.py"]
