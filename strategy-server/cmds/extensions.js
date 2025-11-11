const request = require("request-promise-native");

const globals = require("../globals");
const db = require("../db");


/*
<arguments array> <extensionId number> ext
*/


module.exports.cmds = {
    "ext" : async state => {
        const extensionId = state.stack.pop();
        const stack = state.stack.pop();
        let resp;
        try {
            resp = await request(globals.extension_base_url + "/invoke/realtime/" + extensionId, {
                method: "POST",
                json: { stack }
            });

	    //console.log("resp:", resp, typeof resp);
            //resp = JSON.parse(resp);
        } catch (e) {
            console.error("ext command: ", e);
            console.log("ext command: ", { resp, stack, extensionId });
        }

        if (resp.errors)
            state.error = state.error.concat(resp.errors);
        if (resp.resolutions)
            state.resolutions = state.resolutions.concat(resp.resolutions);
    	state.stack.push(resp.return);

    },


};

module.exports.timeline = {
    "ext" : {
        action: async (args, state, ts) => {
            const extensionId = args[0].value;

            let resp;
            try {
                resp = await request(globals.extension_base_url + "/invoke/timeline/" + extensionId, {
                    method: "POST",
                    json: {
                        stack: args[1].value,
                        period: state.period,
                        ts: ts
                    },
                });
                //resp = JSON.parse(resp);

            } catch (e) {
                console.error("ext command: ", e);
                console.error("ext command: ", { resp, args, });
            }

            if (resp.warn)
                state.warn = state.warn.concat(resp.warn);
            if (resp.resolutions)
                state.resolutions = state.resolutions.concat(resp.resolutions);
            return resp.timeline;
        },
        in: 2, out: 1, dynamic: true,
        args: [
            {
                name: "extension_id",
                type: "number,int"
            }, {
                name: "args",
                type: "array",
            }
        ],

        // todo: generate from provided template using db
        nl: async (args, nl_args) => {
            // console.log({ args, nl_args });
            try {
                // /shrug
                let ext = await db.queryProm("SELECT * FROM extensions WHERE extensionId=?", [ nl_args[0] ], true);
                ext = ext[0];

                if (!ext)
                    throw "no extension";
                if (!ext.template)
                    throw "no template :(";
                if (!ext.parameters)
                    return ext.template;

                const params = JSON.parse(ext.parameters);
                let ret = ext.template;
                Object.keys(params).forEach((param, i) =>
                    ret = ret.replace(`{{${param}}}`, nl_args[i + 1]));
                return ret;

            } catch(e) {
                return `Extension#${nl_args[0]} acting on ${nl_args[1]}`;
            }
        },

        template: "{{0}} extension#{{1}}"
    }
};

module.exports.meta = {
    "ext" : {
        title: "Extension",
        subtitle: "Internal tool to manually use an extension",
        in: 2, out: 1, hidden: true,
        dynamic: true,
        params: {
            "Arguments" : {
                type: "list",
                tooltip: "A list of arguments required by given extension",
                input: {
                    type: "disabled",
                    constraints: [ ],
                }
            },
            "Extension-ID" : {
                type: "number",
                tooltip: "ID of desired extension",
                input: {
                    type: "number",
                    constraints: [ "positive", "integer" ]
                }
            }
        },
        category: "Developer Tools",
        template: "extension#{{Extension-ID}}({{Arguments}})",
        syntax: "{{Arguments}} {{Extension-ID}} ext",
        returns: "any"
    },
};
