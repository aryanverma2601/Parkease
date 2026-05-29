# Evaluation Script

This script is a practical guide for explaining ParkEase during a project evaluation.

## 1. Project Introduction

ParkEase is a smart parking management platform built to solve the problem of finding and reserving parking spaces in busy areas. The system connects three major users: drivers, parking managers, and admins. A driver can search nearby parking lots, check availability, reserve a spot, add vehicles, complete payment, and receive notifications. A manager can register parking lots, manage spots, and track bookings. An admin can approve lots, manage user roles, and monitor overall platform activity.

The project is built as a full-stack application. The frontend is developed in Angular, and the backend is built using Spring Boot microservices. Instead of one large backend, each major business area is separated into its own service. These services are connected through an API Gateway and registered in Eureka for service discovery.

## 2. End-to-End Flow

Start with the frontend.

1. A user opens the Angular application.
2. If the user is new, they register as Driver, Manager, or Admin.
3. On login, the frontend sends credentials to the backend through the API Gateway.
4. The request reaches `auth-service`.
5. `auth-service` validates the user and returns a JWT token.
6. The frontend stores the token and sends it in future API calls.
7. The Angular route guards protect role-based pages.
8. The JWT interceptor attaches the token to backend requests.
9. The API Gateway receives the request on port `8080`.
10. The gateway forwards the request to the correct microservice.
11. Eureka helps the gateway locate services by name.

## 3. Driver Flow

1. Driver logs in.
2. Driver searches parking lots.
3. Frontend calls `/api/v1/lots`.
4. Gateway forwards to `parkinglot-service`.
5. Driver selects a lot and views spots.
6. Frontend calls `/api/v1/spots`.
7. Driver selects a vehicle and time.
8. Frontend calls `/api/v1/bookings`.
9. `booking-service` reserves the spot using `spot-service`.
10. `booking-service` updates available lot count using `parkinglot-service`.
11. Payment can be created through `payment-service`.
12. Notification events are sent asynchronously using RabbitMQ.

## 4. Manager Flow

1. Manager logs in.
2. Manager registers a parking lot.
3. New lot is saved as pending approval.
4. Admin receives approval notification.
5. After admin approval, the lot becomes visible to drivers.
6. Manager adds and manages spots.
7. Manager can view bookings and analytics.

## 5. Admin Flow

1. Admin logs in.
2. Admin views pending parking lots.
3. Admin approves or rejects lots.
4. Admin manages users and can update roles.
5. Admin views bookings and platform analytics.

## 6. Why Java 17?

Java 17 is a long-term support version. It is stable, widely used in production, and fully supported by Spring Boot 3. It gives better performance, modern language features, and long-term maintenance support compared to older Java versions.

## 7. Why Maven?

Maven is used for dependency management and project build automation. In this project, Maven manages all Spring Boot, JPA, Security, Eureka, Swagger, MySQL, RabbitMQ, and testing dependencies. Since the backend is multi-module, Maven also helps build all services from one parent `pom.xml`.

## 8. Why JPA Instead of JDBC?

JDBC requires writing SQL and manually mapping result sets to Java objects. JPA provides an ORM layer where Java entities are mapped to database tables. This reduces boilerplate code and makes CRUD operations easier through repositories.

Example:

```java
Optional<User> findByEmail(String email);
```

Spring Data JPA automatically creates the query implementation based on the method name.

## 9. Why ResponseEntity?

`ResponseEntity` lets the controller control the HTTP status code, headers, and response body.

Example:

```java
return ResponseEntity.ok(user);
```

Without `ResponseEntity`, Spring can still return data, but we lose clear control over status codes like `201 Created`, `400 Bad Request`, `401 Unauthorized`, or `404 Not Found`.

## 10. What Layer Is Tested?

The backend mainly tests the service layer using JUnit and Mockito because the service layer contains business logic. Repositories are usually covered by Spring Data JPA behavior, and controllers can be tested separately with MockMvc if required.

The frontend uses Karma and Jasmine for Angular unit tests. Useful frontend test areas are services, guards, interceptors, and components.

## 11. What Is Global Exception Handling?

Global exception handling means handling errors in one central class instead of writing try-catch blocks in every controller. In Spring Boot, this is usually done using `@ControllerAdvice` and `@ExceptionHandler`.

Benefits:

- Cleaner controller code
- Consistent error response format
- Easier debugging
- Central place to manage application errors

## 12. What Is Async Notification?

Async notification means the main operation does not wait for notification processing to finish. For example, after booking a spot, the booking should be saved immediately. Notification creation can happen separately through RabbitMQ.

This improves performance and avoids failing the main booking just because notification delivery has a delay.

## 13. Quick Closing

ParkEase demonstrates a complete full-stack microservices workflow: Angular frontend, JWT authentication, API Gateway, Eureka service discovery, independent Spring Boot services, MySQL databases, RabbitMQ notifications, Swagger documentation, SonarQube configuration, and unit testing.
