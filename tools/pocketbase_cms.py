"""Private PocketBase record access for the local editor."""
import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

API = "http://127.0.0.1:8090/api/collections/portfolio_notes/records"
FIELDS = ("slug", "title", "topic", "summary", "body", "mode", "status")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class PocketBase:
    def __init__(self):
        self.token = os.environ.get("PORTFOLIO_POCKETBASE_TOKEN")
        if not self.token:
            raise ValueError("Set PORTFOLIO_POCKETBASE_TOKEN to use PocketBase.")
        self.opener = build_opener(ProxyHandler({}), NoRedirect())

    def request(self, method, suffix="", data=None):
        request = Request(
            API + suffix,
            data=json.dumps(data).encode() if data is not None else None,
            headers={"Authorization": self.token, "Content-Type": "application/json"},
            method=method,
        )
        try:
            with self.opener.open(request, timeout=5) as response:
                return None if response.status == 204 else json.load(response)
        except HTTPError as error:
            if error.code == 404 and method == "GET":
                raise ValueError(
                    "PocketBase returned HTTP 404 for portfolio_notes. "
                    "Check that the running instance uses the project's data directory "
                    "and has applied the notes migration."
                ) from error
            raise ValueError(f"PocketBase rejected the {method} request (HTTP {error.code}).") from error
        except (URLError, TimeoutError) as error:
            raise ValueError("PocketBase is unavailable at 127.0.0.1:8090.") from error

    def records(self):
        page = 1
        while True:
            query = urlencode({"page": page, "perPage": 100, "sort": "slug"})
            result = self.request("GET", "?" + query)
            yield from result["items"]
            if page >= result["totalPages"]:
                return
            page += 1

    def get(self, slug):
        query = urlencode({"filter": "slug = " + json.dumps(slug), "perPage": 1})
        records = self.request("GET", "?" + query)["items"]
        return records[0] if records else None

    def save(self, values, previous=None):
        payload = {field: values[field] for field in FIELDS}
        if previous:
            return self.request("PATCH", "/" + previous["id"], payload)
        return self.request("POST", data=payload)

    def discard(self, record):
        self.request("DELETE", "/" + record["id"])
