# ParkEase Frontend

ParkEase Frontend is an Angular 17 single-page application for the ParkEase smart parking platform. It provides role-based dashboards for drivers, managers, and admins, and communicates with the Spring Boot microservices backend through the API Gateway.

The frontend does not call every backend service directly. It calls:

```text
http://localhost:8080/api/v1
```

The backend API Gateway then forwards the request to the correct microservice.

## Tech Stack

- Angular 17
- TypeScript
- Angular Router
- Angular HTTP Client
- Reactive forms
- Route guards
- HTTP interceptor for JWT
- Leaflet with OpenStreetMap for maps
- Karma and Jasmine for frontend tests

## Main Features

| Role | Features |
| --- | --- |
| Driver | Search lots, view map, manage vehicles, reserve spots, view bookings, make payments, view notifications |
| Manager | Register parking lots, manage spots, view bookings, view lot analytics |
| Admin | Approve lots, manage users and roles, view all bookings, view platform analytics |

## Project Flow

```mermaid
flowchart LR
    U["User"] --> UI["Angular UI"]
    UI --> GUARD["Auth and Role Guards"]
    UI --> INT["JWT HTTP Interceptor"]
    INT --> GW["API Gateway<br/>localhost:8080/api/v1"]
    GW --> MS["Spring Boot Microservices"]
```

## Authentication Flow

1. User logs in or registers from the Angular UI.
2. Backend returns a JWT token.
3. Frontend stores the token in local storage.
4. Angular HTTP interceptor attaches `Authorization: Bearer <token>` to API requests.
5. Route guards protect role-specific pages such as `/driver`, `/manager`, and `/admin`.
6. If a request returns `401`, the user is redirected to login.

## Map Usage

The project uses Leaflet with OpenStreetMap tiles to display parking lot locations on the frontend. This is useful because it does not require a paid Google Maps API key for local development.

## Folder Structure

```text
src/
  app/
    core/
      guards/
      interceptors/
      models/
      services/
    pages/
      admin/
      auth/
      driver/
      manager/
      notifications/
      profile/
    shared/
    app.routes.ts
    app.config.ts
  environments/
    environment.ts
  styles.scss
```

## Environment

The default API URL is configured in:

```text
src/environments/environment.ts
```

Default local configuration:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api/v1',
  authServiceUrl: 'http://localhost:8081',
  appName: 'ParkEase'
};
```

## Install

```bash
npm install
```

## Run Locally

```bash
npm start
```

The app runs at:

```text
http://localhost:4200
```

Make sure the backend API Gateway is running at:

```text
http://localhost:8080
```

## Build

```bash
npm run build
```

Production build output is created in:

```text
dist/parkease-frontend
```

## Test

```bash
npm test
```

Frontend tests use Karma and Jasmine. The most useful layers to test are components, route guards, services, and interceptors.

## Useful Evaluation Explanation

The frontend is responsible for user interaction, form handling, route navigation, and showing data. It does not directly know the internal backend service ports. It only talks to the API Gateway. The JWT interceptor adds the token automatically, and guards decide whether a user can access driver, manager, or admin pages.

## Backend Dependency

This frontend expects the ParkEase backend services to be running:

- Eureka: `http://localhost:8761`
- API Gateway: `http://localhost:8080`
- Auth service: `http://localhost:8081`
- Other services: ports `8082` to `8088`
