
from app.services.supabase_service import supabase_store

try:
    client = supabase_store.client

    if client is None:
        print("ERROR: Supabase configuration missing")
    else:
        result = (
            client.table("meetings")
            .select("id")
            .limit(1)
            .execute()
        )

        print("SUCCESS: Supabase connected!")
        print("Database query successful.")
        print("Rows returned:", len(result.data))

except Exception as error:
    print("SUPABASE CONNECTION FAILED")
    print(type(error).__name__, str(error))
