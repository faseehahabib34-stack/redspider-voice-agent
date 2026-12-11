import app from "./app.js";
import { env } from "./config/environment.js";

app.listen(env.port, "0.0.0.0", () => {
  console.log(`RedSpider Voice Agent running on port ${env.port}`);
});