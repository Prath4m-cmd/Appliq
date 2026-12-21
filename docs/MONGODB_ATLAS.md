# MongoDB Atlas setup

1. **Create an account / project** at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster (any region near you).
2. **Create a database user**: *Security → Database Access → Add New Database User* → authentication method *Password*. Give it the *Read and write to any database* role (or restrict it to the `applytrack` database). Use a strong generated password.
3. **Allow network access**: *Security → Network Access → Add IP Address*. Add your current IP for development. For a deployed server, add its egress IP(s). (`0.0.0.0/0` allows everyone and is not recommended.)
4. **Get the connection string**: *Database → Connect → Drivers* → copy the `mongodb+srv://…` URI.
5. Insert your **database name** before the `?` and URL-encode special characters in the password:

   ```
   mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/applytrack?retryWrites=true&w=majority
   ```
6. Put it in `server/.env` as `MONGO_URI=…` (never commit this file).
7. Run `npm run dev:server`. You should see `MongoDB connected`. If you get a connection error, the usual causes are: IP not allowed in Network Access, wrong password / un-encoded special characters, or a missing database name.

Collections (`users`, `applications`, `applicationevents`) and their indexes are created automatically on first use.
