# Http-Server

Boot.dev course

## List chirps

`GET /api/chirps` returns all chirps in a JSON array, oldest first. To list one
author's chirps, pass their user ID as the optional `authorId` query parameter.

```sh
curl 'http://localhost:8080/api/chirps?authorId=5a47789c-a617-444a-8a80-b50359247804'
```

Each chirp includes `id`, `userId`, `body`, `createdAt`, and `updatedAt`. The
server returns `200 OK` with `[]` when no chirps match. An empty, invalid, or
repeated `authorId` returns `400 Bad Request`.
