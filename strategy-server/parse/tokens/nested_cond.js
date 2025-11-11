
// nested condition expression

// used for short-circuit logic
module.exports = [{
    condition: (token, state) => token.match(/\?\{(.+)\}/),

    //
    action: (token, state) => {
        // pull out inner contents
        const equiv = token.match(/\?\{(.+)\}/)[1].trim();
        state.stack.push(equiv);
    },

    //
    timeline: (token, state) => {

        const equiv = token.match(/\?\{(.+)\}/)[1].trim();
        state.stack.push({ '*' : {
            type: "value",
            value: equiv,
            ts: '*',
        }});
    },

    static: true,
    literal: true,
    in: 0, out: 1,
}];
