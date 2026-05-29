# ParkEase Backend

ParkEase is a smart parking management backend built with Spring Boot microservices. It supports driver registration, vehicle management, parking lot discovery, spot availability, booking, payment records, notifications, analytics, admin approvals, and manager operations through a centralized API Gateway.

The backend is designed as independent services registered with Eureka. The frontend calls only the API Gateway on port `8080`; the gateway forwards requests to the correct service using Eureka service names.

## Architecture

```mermaid
flowchart LR
    FE["Angular Frontend<br/>localhost:4200"] --> GW["API Gateway<br/>parkease-web :8080"]
    GW --> EU["Eureka Discovery Server<br/>:8761"]
    GW --> AUTH["auth-service<br/>:8081"]
    GW --> LOT["parkinglot-service<br/>:8082"]
    GW --> SPOT["spot-service<br/>:8083"]
    GW --> BOOK["booking-service<br/>:8084"]
    GW --> PAY["payment-service<br/>:8085"]
    GW --> NOTI["notification-service<br/>:8086"]
    GW --> VEH["vehicle-service<br/>:8087"]
    GW --> ANA["analytics-service<br/>:8088"]

    BOOK --> SPOT
    BOOK --> LOT
    PAY --> BOOK
    ANA --> LOT
    ANA --> BOOK
    ANA --> PAY
    LOT --> AUTH

    BOOK -. async events .-> MQ["RabbitMQ"]
    PAY -. async events .-> MQ
    LOT -. async events .-> MQ
    MQ --> NOTI
```

## Services

| Module | Port | Responsibility | Database |
| --- | ---: | --- | --- |
| `discovery-server` | 8761 | Eureka registry for service discovery | none |
| `parkease-web` | 8080 | API Gateway, request routing, JWT validation | none |
| `auth-service` | 8081 | Users, login, JWT, roles, OAuth login | `parkease_auth` |
| `parkinglot-service` | 8082 | Parking lots, manager lots, approval workflow | `parkease_lots` |
| `spot-service` | 8083 | Parking spots and spot status | `parkease_spots` |
| `booking-service` | 8084 | Reservations, cancellations, booking status | `parkease_bookings` |
| `payment-service` | 8085 | Payment records, receipts, Razorpay order support | `parkease_payments` |
| `notification-service` | 8086 | User notifications and async message handling | `parkease_notifications` |
| `vehicle-service` | 8087 | Driver vehicles | `parkease_vehicles` |
| `analytics-service` | 8088 | Platform and parking-lot analytics | `parkease_analytics` |

## Tech Stack

- Java 17
- Spring Boot 3
- Spring Security with JWT
- Spring Data JPA / Hibernate
- Spring Cloud Netflix Eureka
- Maven multi-module build
- MySQL
- RabbitMQ for async notification events
- Swagger / Springdoc OpenAPI
- SonarQube configuration
- JUnit and Mockito tests

## Prerequisites

- Java 17
- Maven 3.8+
- MySQL 8
- RabbitMQ
- Docker Desktop, optional but recommended for MySQL and RabbitMQ

## Environment Variables

Before running locally, set the required values or use the defaults shown in the service property files.

| Variable | Purpose |
| --- | --- |
| `MYSQL_PASSWORD` | MySQL root password used by all services |
| `JWT_SECRET` | Shared JWT signing secret used by gateway and services |
| `RAZORPAY_KEY_ID` | Razorpay test/live key id |
| `RAZORPAY_KEY_SECRET` | Razorpay test/live key secret |
| `GOOGLE_CLIENT_ID` | Google OAuth client id |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GITHUB_CLIENT_ID` | GitHub OAuth client id |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret |
| `MAIL_USERNAME` | SMTP email username |
| `MAIL_PASSWORD` | SMTP app password |

Example on PowerShell:

```powershell
$env:MYSQL_PASSWORD="your_mysql_password"
$env:JWT_SECRET="your_very_long_256_bit_secret_key_for_parkease"
$env:RAZORPAY_KEY_ID="your_razorpay_key_id"
$env:RAZORPAY_KEY_SECRET="your_razorpay_key_secret"
```

## Run Infrastructure

Start MySQL and RabbitMQ with Docker:

```bash
docker compose up -d mysql rabbitmq
```

RabbitMQ dashboard:

```text
http://localhost:15672
username: guest
password: guest
```

## Build

From the backend root:

```bash
mvn clean install -DskipTests
```

To compile without packaging:

```bash
mvn -DskipTests compile
```

## Run All Services

Windows:

```bat
start-all.bat
```

Linux/macOS:

```bash
chmod +x start-all.sh
./start-all.sh
```

Recommended startup order if running manually:

1. `discovery-server`
2. `auth-service`
3. `parkinglot-service`
4. `spot-service`
5. `booking-service`
6. `payment-service`
7. `vehicle-service`
8. `notification-service`
9. `analytics-service`
10. `parkease-web`

## Important URLs

| Tool | URL |
| --- | --- |
| API Gateway | `http://localhost:8080` |
| Eureka Dashboard | `http://localhost:8761` |
| Auth Swagger | `http://localhost:8081/swagger-ui.html` |
| Parking Lot Swagger | `http://localhost:8082/swagger-ui.html` |
| Spot Swagger | `http://localhost:8083/swagger-ui.html` |
| Booking Swagger | `http://localhost:8084/swagger-ui.html` |
| Payment Swagger | `http://localhost:8085/swagger-ui.html` |
| Notification Swagger | `http://localhost:8086/swagger-ui.html` |
| Vehicle Swagger | `http://localhost:8087/swagger-ui.html` |
| Analytics Swagger | `http://localhost:8088/swagger-ui.html` |
| RabbitMQ Dashboard | `http://localhost:15672` |

## End-to-End Flow

1. A user registers or logs in through `auth-service`.
2. `auth-service` returns a JWT containing user identity and role.
3. The Angular frontend stores the token and sends it in the `Authorization` header.
4. The frontend calls the API Gateway at `http://localhost:8080/api/v1`.
5. The gateway validates the token and forwards the request to the correct service.
6. Eureka helps the gateway resolve service names such as `booking-service` and `payment-service`.
7. For booking, `booking-service` checks the selected spot, reserves it, decreases available lot count, and stores the booking.
8. For payment, `payment-service` creates a payment record and can create a Razorpay order when keys are configured.
9. Services publish notification events to RabbitMQ.
10. `notification-service` consumes events and stores notifications for users.
11. Admins approve parking lots, manage users, and view platform analytics.
12. Managers manage their lots, spots, bookings, and analytics.
13. Drivers search nearby lots, manage vehicles, book spots, pay, and view notifications.

## Security

- JWT authentication is enabled in the gateway and backend services.
- Public endpoints include login, registration, Swagger, and API docs.
- Protected endpoints require `Authorization: Bearer <token>`.
- Role-based flows are handled across frontend guards and backend role data.
- Internal service-to-service calls forward the incoming JWT where required.

## API Gateway

The gateway module is `parkease-web`. It exposes public routes under `/api/v1/**` and forwards them to registered services:

| Gateway Path | Service |
| --- | --- |
| `/api/v1/auth/**` | `auth-service` |
| `/api/v1/lots/**` | `parkinglot-service` |
| `/api/v1/spots/**` | `spot-service` |
| `/api/v1/bookings/**` | `booking-service` |
| `/api/v1/payments/**` | `payment-service` |
| `/api/v1/notifications/**` | `notification-service` |
| `/api/v1/vehicles/**` | `vehicle-service` |
| `/api/v1/analytics/**` | `analytics-service` |

## Eureka

Eureka is used for service discovery. Every service registers itself using `spring.application.name`, and the gateway uses those names instead of fixed localhost URLs. This makes the architecture closer to production microservices because service instances can change ports or scale without changing frontend code.

Check registered services at:

```text
http://localhost:8761
```

## Swagger

Swagger UI is available per service. Example:

```text
http://localhost:8081/swagger-ui.html
```

Use Swagger to inspect endpoints, request bodies, response bodies, and status codes. For protected endpoints, send the JWT in the Authorization header if required.

## SonarQube

The project includes `sonar-project.properties`.

Start SonarQube:

```bash
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
```

Run analysis:

```bash
mvn clean verify sonar:sonar -Dsonar.host.url=http://localhost:9000 -Dsonar.token=YOUR_TOKEN
```

## Testing

Run all tests:

```bash
mvn test
```

Run tests for one service:

```bash
mvn -pl booking-service test
```

Testing mainly covers the service layer using JUnit and Mockito. This is useful because service classes contain business rules such as booking creation, status changes, payment calculations, and repository interaction.

## Project Structure

```text
parkease/
  discovery-server/
  parkease-web/
  auth-service/
  parkinglot-service/
  spot-service/
  booking-service/
  payment-service/
  notification-service/
  vehicle-service/
  analytics-service/
  docker-compose.yml
  pom.xml
  sonar-project.properties
  start-all.bat
  start-all.sh
```

## Common Troubleshooting

If Eureka does not show services, start `discovery-server` first and then restart each service.

If booking or payment returns `401`, log out and log in again so the frontend has a fresh JWT.

If notification logs show RabbitMQ connection errors, start RabbitMQ on port `5672`.

If Swagger shows `401`, open the correct service URL such as `http://localhost:8081/swagger-ui.html` and make sure Swagger paths are allowed in security config.

If MySQL connection fails, check that MySQL is running on port `3306` and `MYSQL_PASSWORD` matches your local password.
