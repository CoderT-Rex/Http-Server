# Http-Server

Boot.dev course

## List chirps

`GET /api/chirps` returns a JSON array of chirps ordered by creation time.
Both query parameters are optional and can be combined.

| Parameter | Values | Default |
| --- | --- | --- |
| `authorId` | One author's user ID (UUID) | All authors |
| `sort` | `asc` for oldest first or `desc` for newest first | `asc` |

```sh
curl 'http://localhost:8080/api/chirps?sort=desc'
curl 'http://localhost:8080/api/chirps?authorId=5a47789c-a617-444a-8a80-b50359247804&sort=asc'
```

Each chirp includes `id`, `userId`, `body`, `createdAt`, and `updatedAt`. The
server returns `200 OK` with `[]` when no chirps match. Empty, invalid, or
repeated values for either parameter return `400 Bad Request`.
