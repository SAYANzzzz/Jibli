"""Read every page instead of silently accepting the Data API's row cap."""

PAGE_SIZE = 500


def all_rows(query):
    rows = []
    while True:
        batch = query.range(len(rows), len(rows) + PAGE_SIZE - 1).execute().data or []
        if not batch:
            return rows
        rows.extend(batch)


def related_rows(db, table, field, ids, columns='*'):
    rows = []
    unique_ids = list(dict.fromkeys(ids))
    # Keep URL-based IN filters bounded even with thousands of orders.
    for start in range(0, len(unique_ids), 100):
        rows.extend(all_rows(db.table(table).select(columns)
            .in_(field, unique_ids[start:start + 100])
            .order('created_at').order('id')))
    return rows
