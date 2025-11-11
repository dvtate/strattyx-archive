

const request = require("request-promise-native");
const broker_base_url = require("./globals").broker_base_url;
const db = require("./db")


// positive quantitiy = buy,
// negative quantitiy = sell
module.exports.trade = async (userId, accountId, symbol, quantity, unitPrice) => {
    if (quantity != 0) {
        let firm;
        let brokerAccountId;
        try {
            const q = await db.queryProm(`SELECT B.firm, A.brokerAccountId
            FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId
            WHERE A.accountId=?`, [ accountId ], true);

            firm = q[0].firm;
            brokerAccountId = q[0].brokerAccountId;
        } catch (e) {
            console.error("database error:", e);
            return null;
        }

        // remove subpenny
        unitPrice = Math.round(unitPrice * 100) / 100;

        try {
            const t = await request(`${broker_base_url}/users/${userId}/accounts/${firm}/${brokerAccountId}/trade`, {
                method: "POST",
                json: {
                    direction: quantity > 0 ? "buy" : "sell",
                    quantity: Math.abs(quantity),
                    symbol, unitPrice,
                },
            });

            return t;
        } catch (e) {
            console.error("broker api error", e);
            return { errorMessage: "strattyx broker service experienced a temporary outage, sorry" };
        }
    }
};
