# Deployment Notes

ParkEase can be deployed in different ways depending on the goal: full production deployment, lightweight demo deployment, or local development.

## Local Development

For local development, the recommended setup is:

- Run MySQL locally or with Docker.
- Run RabbitMQ locally or with Docker.
- Run all Spring Boot services from the IDE or `start-all.bat`.
- Run Angular with `npm start`.

This is the easiest way to demonstrate the complete microservices flow without cloud cost.

## Demo Deployment

If cost is a concern, deploy only:

- Angular frontend
- API Gateway
- Auth service
- One important business service, such as booking or parking lot service
- One database instance

This is enough to prove the architecture and communication pattern without running every microservice in the cloud.

## Why Not Deploy All Services on a Free/Small Plan?

The backend has multiple independent services. Each service needs CPU, RAM, startup time, logs, and usually environment variables. A full deployment would require:

- Discovery server
- API Gateway
- Auth service
- Parking lot service
- Spot service
- Booking service
- Payment service
- Vehicle service
- Notification service
- Analytics service
- MySQL
- RabbitMQ

On many cloud platforms, each running service can count as a separate instance/container. Deploying all services can exceed free-tier limits or generate a bill.

## Suggested Cloud Strategy

For a cost-friendly demonstration:

1. Deploy the Angular frontend to Vercel or Netlify.
2. Deploy the API Gateway and one backend service to Render, Railway, or another Java-capable host.
3. Use a managed MySQL database only if required.
4. Keep RabbitMQ optional for the demo unless notification flow must be shown.

## Production Strategy

For a real production deployment:

- Containerize every backend service.
- Use Docker Compose for a single VM deployment or Kubernetes for scalable deployment.
- Use managed MySQL.
- Use managed RabbitMQ or a cloud message broker.
- Store secrets in platform environment variables.
- Enable HTTPS.
- Configure CORS for the production frontend domain.
- Add central logging and monitoring.

## Important Environment Variables

```text
MYSQL_PASSWORD
JWT_SECRET
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET
MAIL_USERNAME
MAIL_PASSWORD
```

Never commit real secrets to GitHub. Use `.env.example` only as a template.
