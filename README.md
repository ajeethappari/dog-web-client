# Dog Web Client

An Angular app for browsing, searching, and managing dog breeds and sub-breeds.

## Prerequisites

- Git
- Docker Desktop

## Run locally

Start Docker, clone both repositories into the same directory, and start the API
and its database.

```sh
git clone https://github.com/ajeethappari/dog-api-service.git
git clone https://github.com/ajeethappari/dog-web-client.git
cd dog-api-service
docker compose up -d --build
```

Compose starts MongoDB, imports the starter dog catalog, and exposes the API on
port 8081. Start the web client from its own checkout.

```sh
cd ../dog-web-client
docker compose up -d --build
```

Open [http://localhost:4200](http://localhost:4200). Use the search box to find a
breed or sub-breed. Use **Add dog**, **Edit**, or **Delete** to manage records.


## Other links

- [Backend repository](https://github.com/ajeethappari/dog-api-service)
- [Dog Directory Dashboard (UI)](https://dog-web-client.onrender.com)

> **Note** — [Dog Directory Dashboard](https://dog-web-client.onrender.com) may take about 10 seconds to load
> after a period of inactivity while the API starts up on Render's free tier.
