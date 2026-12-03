# [dog-web-client](https://github.com/ajeethappari/dog-web-client)

Browse and manage dog breeds and sub-breeds with Angular, the Go Dog API, and
MongoDB.

## Run only the frontend with Docker

From `dog-web-client`, run:

```sh
docker compose up -d --build
```

Open http://localhost:4200. This starts only the frontend. On Docker Desktop,
it connects to the API on host port 8081. From the backend checkout you are
actually running, start the API with:

```sh
DOG_BACKEND_PORT=8081 docker compose up -d --build --wait
```

To use plain `docker compose up` on future starts, set `DOG_BACKEND_PORT=8081`
in that backend checkout's `.env` file. You can start either service first.
The page retries connection errors for about 30 seconds. If the API takes
longer to start, select **Retry** once it is healthy.

For an API on a different host or port, set `DOG_API_UPSTREAM` to its reachable
hostname and port. The shared-network setup below also works without a host API
port.

## Run both projects with Docker

Install Docker Desktop on macOS or Windows, or Docker Engine with the Compose
plugin on Linux. `compose.full.yaml` defaults to
`../../Documents/golang/dog-api-service/docker-compose.yml` relative to
`dog-web-client`. If your checkout is elsewhere, export `DOG_API_COMPOSE_FILE`
with the absolute path to its `docker-compose.yml`. Run these commands from
`dog-web-client`:

```sh
DOG_BACKEND_PORT=8081 docker compose -f compose.full.yaml up -d --build --wait
```

Open http://localhost:4200. Nginx serves Angular and forwards `/api/` to the Go
container on the Compose network. The shared Compose project name reuses the
backend's existing MongoDB volume. Docker builds Angular inside the container.

The backend's Compose migrations create the name index and import the dog
dataset during startup.

Use the search field to find names or sub-breeds across the catalog. **Previous**
and **Next** move through the results 10 at a time. Choose **Add dog** to create
a record, or **Edit** or **Delete** in its row. To check persistence, create and
edit a temporary record, delete it, then reopen the app and search for it.
MongoDB keeps the changes in the `mongodb_data` volume. Use `docker compose -f compose.full.yaml down`
to stop the local stack and retain its data. Adding `-v` deletes the volume.

## Host publicly from your own computer

You can use your laptop as the host. Docker runs the app and Caddy on it, so this
setup needs no separate VM rental. Reviewers can use the local Docker steps above
to run their own copy. The submission still needs a public URL that reviewers can
open from another network.

1. **Check your internet connection.** A typical home IPv4 setup needs a
   publicly routable address and access to your router's port-forwarding settings.
   Compare the router's WAN IPv4 address with the public IPv4 address reported by
   an IP lookup. If they differ, check for an upstream router or ISP carrier-grade
   NAT. If your ISP blocks inbound ports or uses carrier-grade NAT, ask it for
   public IPv4 or use a host with reachable inbound ports.
2. **Set up a hostname.** Create an available [Duck DNS subdomain](https://www.duckdns.org/about.jsp)
   or use a domain you already own. Point it at your public IP and update DNS
   when the IP changes.
3. **Forward traffic to the laptop.** Reserve a LAN IP for the laptop in your
   router settings. Forward TCP ports `80` and `443` to the same ports on that LAN
   IP and allow them through the host firewall. Caddy handles the public HTTPS
   certificate. See the [Caddy HTTPS requirements](https://caddyserver.com/docs/automatic-https).
4. **Start the public stack.** Use Docker Compose v2.24.4 or later. From
   `dog-web-client`, replace the example hostname and run:

   ```sh
   export DOG_PUBLIC_HOST=your-subdomain.duckdns.org
   docker compose -f compose.full.yaml -f compose.public.yaml up -d --build --wait
   ```

   Caddy serves the public website, and the Go API and MongoDB use the
   internal Docker network. The local preview remains available at
   `http://localhost:4200`.
5. **Verify from outside your Wi-Fi.** Open `https://` followed by your hostname
   on a phone using mobile data. Run the create, edit, and delete check above.
   Keep the laptop awake, connected, and running Docker while the link is being
   reviewed. To stop public hosting and keep the data, run
   `docker compose -f compose.full.yaml -f compose.public.yaml down` in the same
   shell.

## Angular development server

Start the Go API and MongoDB from the `dog-api-service` folder with
`docker compose up -d --build`.

From this frontend folder, run the following commands with Node.js 24.

```sh
npm ci
npm start
```

Open http://localhost:4200. The Angular development server forwards `/api` to
`http://127.0.0.1:8080`. Set `DOG_API_TARGET` to change the development proxy target.

If port 8080 is already in use, start Compose with
`DOG_BACKEND_PORT=8081 docker compose up -d` and start Angular with
`DOG_API_TARGET=http://127.0.0.1:8081 npm start`.

Run `npm run build` to produce the frontend in `dist/dog-web-client/browser`. Serve
that directory and route `/api/` on the same origin to the Go backend in production.

## Run the Docker services independently

Start the backend and its database from the `dog-api-service` folder.

```sh
docker compose up -d --build --wait
```

From `dog-web-client`, start the frontend and connect it to the existing API.

```sh
docker compose -f compose.yaml -f compose.api.yaml up -d --build
```

Open http://localhost:4200. This command starts only the frontend. It joins
the backend's Compose network and reaches the API directly at `backend:8080`.
If you use a different backend Compose project name, set `DOG_API_NETWORK`
to its network name. Stop the frontend with `docker compose down` from
`dog-web-client` before tearing down the backend's network.

## How the Angular frontend works

- `src/main.ts` starts the Angular app and registers `HttpClient`.
- `src/app/app.html` contains the page, search box, table, and dialogs. For
  example, `(click)="startEdit(dog)"` calls the component when you click Edit.
- `src/app/app.ts` handles what happens on the page. It uses signals such as
  `dogs` and `loading` to hold values the template displays. Calling
  `dogs.set(...)` updates the list in the template.
- `src/services/dog-api.ts` sends HTTP requests to `/api/v1/dogs`. It uses
  GET to list dogs, POST to add one, PUT to edit one, and DELETE to remove one.

When you type in the search box, the component waits 250 milliseconds after
your last keystroke, then asks the API for page 1 with the search text. The API
returns the matching dogs for that page and the total count. After adding,
editing, or deleting a dog, the component fetches the list again.
