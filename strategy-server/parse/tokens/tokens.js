
// import ./*
const tokens = []
    .concat(require("./nested_cond")); // ?{ ... }


module.exports = {

    // find the token
    find: (tok, state) => tokens.find(t => t.condition(tok, state)),
    some: (tok, state) => tokens.some(t => t.condition(tok, state)),
    // call corresponding action for token
    call: (tok, state, tl) => {
        const t = tokens.find(t => t.condition(tok, state));
        return t ? t[tl ? "timeline" : "action"](tok, state) || true : null;
    },

    tokens: tokens,
};
