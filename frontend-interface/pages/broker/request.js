const Axios = require("axios")
const { broker_url } = require("../../globals")
const https = require("https")

const axios = Axios.create({
    baseURL: broker_url,
    validateStatus: () => true,
    httpsAgent: new https.Agent({
        rejectUnauthorized: false
    })
})

module.exports = axios
