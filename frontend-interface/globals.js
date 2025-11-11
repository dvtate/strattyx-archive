const config = {
  default: {
    env: "default",
    pw_salt: "",
    smtp_server: "",
    smtp_user: "",
    smtp_password: "",
    alphavantage_key: "",
    cryptopanic_key: "",
    twitter_auth: {
      // TODO: switch to commercial
      consumer_key: "",
      consumer_secret: "",
      access_token: "",
      access_token_secret: "",
    },
    devopsToken: "",
  },

  production: {
    env: "production",
    port: 80,

    db: {
      host: "",
      user: "admin",
      password: "",
      database: "",
    },
    ro_db: {
      host: "",
      user: "admin",
      password: "",
      database: "",
    },

    frontend_base_url:
      "http://ip-172-31-10-47.us-east-2.compute.internal:61815",
    strategy_server_url: "http://ip-172-31-28-154.us-east-2.compute.internal",
    broker_url: "http://ip-172-31-14-243.us-east-2.compute.internal:21815",
    quote_base_url: "http://ip-172-31-28-154.us-east-2.compute.internal:2731",
    newsman_base_url: "http://ip-172-31-28-154.us-east-2.compute.internal:5050",
  },
  staging: {
    env: "staging",
    port: 80,

    db: {
      host: "",
      user: "admin",
      password: "",
      database: "",
    },
    ro_db: {
      host: "",
      user: "admin",
      password: "",
      database: "",
    },

    frontend_base_url: "",
    strategy_server_url: ":19201",
    broker_url: ":21815",
    quote_base_url: ":2731",
    newsman_base_url: ":5050",
  },
  development: {
    env: "development",
    port: 61815,

    db: {
      host: "localhost",
      user: "",
      password: "",
      database: "",
    },
    ro_db: {
      host: "localhost",
      user: "",
      password: "",
      database: "",
    },

    frontend_base_url: "http://localhost:61815",
    strategy_server_url: "http://localhost:19201",
    broker_url: "http://localhost:21815",
    quote_base_url: "http://localhost:2731",
    newsman_base_url: "http://localhost:5050",
  },
};

const env = process.env.NODE_ENV;
/* istanbul ignore next */
if (!config[env]) {
  console.log(
    "Could not find configuration for environment '%s'. Please check NODE_ENV variable.",
    env,
  );
  console.log(
    "Possible values for NODE_ENV are: %s",
    Object.keys(config)
      .filter((x) => x !== "default")
      .join(", "),
  );
  process.exit(1);
}

const active = config.default;
Object.assign(active, config[env]);
module.exports = active;
