
// runs string as code

/* Why does this still exist?
 - side effects
 - multi-expression conditions without modifying lexer/ast system
 - enforce cacheing
*/

//
module.exports.cmds = {
    "eval" : async state => {
        const parse = require("../parse/parse");
        const cond = state.stack.pop();
        if (typeof cond != "string")
            return state.stack.push(cond);
        let ret = await parse(cond, state.options);
        ret = ret.state.stack[ret.state.stack.length - 1];
        state.resolutions = state.resolutions.concat(ret.state.resolutions);
        state.stack.push(ret);
    }
};

//
module.exports.timeline = {
    "eval" : {
        action: async (args, state, ts) => {
            const tlParse = require("../parse/timeline_parse");
            return (await tlParse(args[0].value, state.period, state.user,  {
                warn: state.warn,
                resolutions: state.resolutions
            })).state.stack.pop();
        },
        in: 1, out: 1, dynamic: true,
        args: [
            {
                name: "macro",
                type: "string"
            },
        ],
        nl: (args, nl_args) => nl_args[0] || args[0],
        template: "{{0}}"
    },
};

module.exports.meta = {
    "eval" : {
        in: 1, out: 1, dynamic: true,
        title: "Eval", 
        subtitle: "Internal tool for leveraging cache and running arbitrary code",
        hidden: true,
        args: {
            "block" : {
                type: "string",
                tooltip: "code",
                input: {
                    type: "text",
                    constraints: [],
                }
            }
        },
        nl: (args, nl_args) => nl_args[0] || args[0],
        template: "Eval {{block}}",
        syntax: "{{block}} eval",
        category: "Developer Tools",
        returns: "any",
    }
};