# ParkEase

ParkEase is a full-stack smart parking management platform built with an Angular frontend and a Spring Boot microservices backend. The system helps drivers find nearby parking lots, check real-time spot availability, reserve a spot, manage vehicles, complete payments, and receive notifications. It also gives parking managers tools to manage lots and spots, while admins can approve lots, manage users, and monitor platform activity.

![ParkEase landing page](docs/screenshots/parkease-landing.png)

## Highlights

- Role-based application for Driver, Manager, and Admin users
- Angular 17 frontend with route guards, JWT interceptor, and Leaflet map UI
- Spring Boot microservices backend using Java 17 and Maven
- API Gateway on port `8080` as the single frontend entry point
- Eureka service discovery for backend service registration
- JWT-based authentication and protected APIs
- MySQL database per service
- RabbitMQ-based async notifications
- Swagger UI for API documentation
- SonarQube configuration for code quality checks
- Unit tests with JUnit, Mockito, Karma, and Jasmine

## Architecture

```mermaid
flowchart LR
    FE["Angular Frontend<br/>localhost:4200"] --> GW["API Gateway<br/>parkease-web :8080"]
    GW --> EU["Eureka Server<br/>:8761"]

    GW --> AUTH["Auth Service<br/>:8081"]
    GW --> LOT["Parking Lot Service<br/>:8082"]
    GW --> SPOT["Spot Service<br/>:8083"]
    GW --> BOOK["Booking Service<br/>:8084"]
    GW --> PAY["Payment Service<br/>:8085"]
    GW --> NOTI["Notification Service<br/>:8086"]
    GW --> VEH["Vehicle Service<br/>:8087"]
    GW --> ANA["Analytics Service<br/>:8088"]

    BOOK --> SPOT
    BOOK --> LOT
    PAY --> BOOK
    ANA --> LOT
    ANA --> BOOK
    ANA --> PAY

    BOOK -. events .-> MQ["RabbitMQ"]
    PAY -. events .-> MQ
    LOT -. events .-> MQ
    MQ --> NOTI
```

## Repository Structure

```text
Parkease/
  parkease-backend/    Spring Boot microservices backend
  parkease-frontend/   Angular 17 frontend
  docs/screenshots/    README screenshots
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Evaluation Script](docs/EVALUATION_SCRIPT.md)
- [Deployment Notes](docs/DEPLOYMENT_NOTES.md)
- [Backend README](parkease-backend/README.md)
- [Frontend README](parkease-frontend/README.md)

## Backend Services

| Service | Port | Responsibility |
| --- | ---: | --- |
| `discovery-server` | 8761 | Eureka registry |
| `parkease-web` | 8080 | API Gateway |
| `auth-service` | 8081 | Users, login, JWT, roles, OAuth |
| `parkinglot-service` | 8082 | Parking lots and approvals |
| `spot-service` | 8083 | Parking spot inventory and status |
| `booking-service` | 8084 | Reservations and booking lifecycle |
| `payment-service` | 8085 | Payment records, receipts, Razorpay support |
| `notification-service` | 8086 | Notifications and RabbitMQ consumers |
| `vehicle-service` | 8087 | Driver vehicle management |
| `analytics-service` | 8088 | Reports and platform analytics |

## Tech Stack

**Frontend**

- Angular 17
- TypeScript
- Angular Router
- Angular HTTP Client
- Leaflet and OpenStreetMap
- Karma and Jasmine

**Backend**

- Java 17
- Spring Boot 3
- Spring Security and JWT
- Spring Data JPA / Hibernate
- Spring Cloud Netflix Eureka
- MySQL
- RabbitMQ
- Swagger / Springdoc OpenAPI
- SonarQube
- JUnit and Mockito

## Local Setup

### 1. Clone

```bash
git clone https://github.com/aryanverma2601/Parkease.git
cd Parkease
```

### 2. Start Infrastructure

```bash
cd parkease-backend
docker compose up -d mysql rabbitmq
```

### 3. Configure Backend Environment

Set your local secrets before running the backend:

```powershell
$env:MYSQL_PASSWORD="your_mysql_password"
$env:JWT_SECRET="change_this_to_a_very_long_secret_key_at_least_256_bits"
$env:RAZORPAY_KEY_ID="your_razorpay_key_id"
$env:RAZORPAY_KEY_SECRET="your_razorpay_key_secret"
```

See:

```text
parkease-backend/.env.example
```

### 4. Run Backend

```bash
mvn clean install -DskipTests
```

On Windows:

```bat
start-all.bat
```

Or run services manually in this order:

```text
discovery-server -> auth-service -> parkinglot-service -> spot-service
-> booking-service -> payment-service -> vehicle-service
-> notification-service -> analytics-service -> parkease-web
```

### 5. Run Frontend

```bash
cd ../parkease-frontend
npm install
npm start
```

Frontend:

```text
http://localhost:4200
```

API Gateway:

```text
http://localhost:8080/api/v1
```

## Important URLs

| Tool | URL |
| --- | --- |
| Frontend | `http://localhost:4200` |
| API Gateway | `http://localhost:8080` |
| Eureka Dashboard | `http://localhost:8761` |
| RabbitMQ Dashboard | `http://localhost:15672` |
| Auth Swagger | `http://localhost:8081/swagger-ui.html` |
| Booking Swagger | `http://localhost:8084/swagger-ui.html` |
| Payment Swagger | `http://localhost:8085/swagger-ui.html` |

## End-to-End Flow

1. User registers or logs in from Angular.
2. Auth service validates credentials and returns a JWT.
3. Angular stores the token and sends it through the HTTP interceptor.
4. Frontend calls the API Gateway only.
5. Gateway validates and forwards requests to backend services.
6. Eureka provides service discovery for gateway routing.
7. Driver searches parking lots and selects a spot.
8. Booking service reserves the spot and updates lot availability.
9. Payment service records payment and can create Razorpay orders.
10. Services publish async notification events through RabbitMQ.
11. Notification service stores user notifications.
12. Admin and manager dashboards show approvals, users, bookings, and analytics.

## Testing

Backend:

```bash
cd parkease-backend
mvn test
```

Frontend:

```bash
cd parkease-frontend
npm test
```

Backend tests focus mainly on the service layer because business logic such as booking, payment, and repository interaction lives there. Frontend tests cover services, guards, and component behavior.

## SonarQube

```bash
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
cd parkease-backend
mvn clean verify sonar:sonar -Dsonar.host.url=http://localhost:9000 -Dsonar.token=YOUR_TOKEN
```

## Project Status

The project is evaluation-ready with frontend, backend, authentication, service discovery, API Gateway routing, Swagger documentation, SonarQube configuration, and upload-safe environment variable based configuration.
