const config = {
  default: {
    env: "default",
    smtp_server: "",
    smtp_user: "",
    smtp_password: "",
    invoke_cache_ttl: 1000 * 30,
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

    frontend_base_url: ":61815",
    strategy_server_url: "",
    newsman_base_url: ":5050",
  },

  staging: {
    env: "staging",
    port: 80,

    db: {
      host: "",
      user: "",
      password: "",
      database: "",
    },
    ro_db: {
      host: "",
      user: "",
      password: "",
      database: "",
    },

    frontend_base_url: "",
    strategy_server_url: ":192011",
    newsman_base_url: ":5050",
  },

  development: {
    env: "development",
    port: 52420,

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
