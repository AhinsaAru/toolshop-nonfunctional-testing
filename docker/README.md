# Running Toolshop locally

All tests in this repo run against a local copy of Toolshop
([testsmith-io/practice-software-testing](https://github.com/testsmith-io/practice-software-testing)).
Never point load, stress, spike or ZAP tests at the hosted `practicesoftwaretesting.com` sites.

## 1. Clone and start

```bash
git clone --depth 1 https://github.com/testsmith-io/practice-software-testing.git toolshop
cd toolshop

# Prebuilt images, fastest and closest to production (used in CI)
docker compose -f docker-compose.prod.yml up --pull missing -d

# Or build from source with live reload (dev only, slower, not for perf numbers)
# docker compose up -d
```

The first start takes up to 5 minutes. Images are about 1.5 GB in total.

Or run the helper from the root of this repo, which clones, starts, seeds and waits until both apps answer:

```bash
./docker/start-toolshop.sh            # clones into ./.toolshop
TOOLSHOP_DIR=../toolshop ./docker/start-toolshop.sh
```

## 2. Ports

| URL                                     | What                   |
|-----------------------------------------|------------------------|
| http://localhost:4200                   | Angular UI (a11y, Lighthouse, ZAP target) |
| http://localhost:8091                   | Laravel REST API (JMeter target) |
| http://localhost:8091/api/documentation | Swagger                |
| http://localhost:1080                   | MailCatcher (dev compose only) |
| http://localhost:8000                   | phpMyAdmin, `root`/`root` (dev compose only) |

Container names come from the clone folder name: `./.toolshop` gives `toolshop-laravel-api-1`.
Check with `docker ps` if you cloned elsewhere. Upstream's README uses `pst-…` names, which only apply to their own setup.

On x86 PCs the `web` (nginx) and `cron` images are pulled as linux/arm64 and run under emulation, with a
platform warning at start. They work, but every API request goes through `web`, so emulation adds latency
to load-test results. Note this in the performance report, or rebuild `web` for amd64 (section 6).

## 3. Reseed (reset the database)

Run before every test run so results are comparable. Load tests create carts and
ZAP posts forms, so data grows between runs.

```bash
./docker/reseed.sh
```

This runs `migrate:fresh --seed` and then `cache:clear`. **Always clear the cache after a reseed.**
The API caches product list, detail and search responses for 5 minutes, and every reseed gives the
products new IDs. Without `cache:clear` the API serves old IDs for up to 5 minutes, so product detail
returns 404 and add-to-cart returns 422. A first 20-user load run failed with 4.9 % errors for exactly this reason.

## 4. Seeded accounts

| Role  | E-mail                                | Password  |
|-------|---------------------------------------|-----------|
| admin | admin@practicesoftwaretesting.com     | welcome01 |
| user  | customer@practicesoftwaretesting.com  | welcome01 |
| user  | customer2@practicesoftwaretesting.com | welcome01 |
| user  | customer3@practicesoftwaretesting.com | pass123   |

The customer accounts are in `performance/data/users.csv`. The admin account is not used by the load tests.

## 5. Useful commands

```bash
docker exec toolshop-laravel-api-1 tail -f storage/logs/laravel.log   # API errors during a run
docker stats                                                          # CPU / memory per container during a run
docker compose -f docker-compose.prod.yml down -v                     # stop and drop volumes
```

Record the host CPU, RAM and Docker resource limits in `docs/performance-report.md`;
numbers from a laptop and from a GitHub runner are not comparable.
