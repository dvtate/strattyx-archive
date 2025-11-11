
const cmds = require("../cmds").timeline;
const specialTokens = require("./tokens/tokens");
const tokenizer = require("./tokenizer");
const parse = require("./parse");


// TODO: Overhaul to support operators which don't push to stack (ie - equals, pop)


// lexicographical types
function tokenType(token) {
    if (cmds[token])
        return "command";
    if (specialTokens.some(token))
        return "special";
    try {
        JSON.parse(token);
        return "literal";
    } catch (e) {
        return "syntax_error";
    }
}

// split expression into lexical token
function lexer(expr, tokens) {
    if (!tokens)
        tokens = tokenizer(expr);
    return tokens.filter(t => t.length).map(t => {
        // what type of token is it?
        const type = tokenType(t);

        // is the token a literal or literal equiv?
        // note: literals can't take arguments
        const literal = type == "literal" ||
            (type == "special" && specialTokens.find(t).literal);


        const cmd = type == "command" ? cmds[t] : {};

        // if given a constant input will the output be constant at all times
        const static = literal || cmd.static;
        let ret =  {
            token: t,
            type: type,
            constant: literal,
            static: static,
        };

        // io
        if (literal) {
            ret.in = 0;
            ret.out = 1;
        } else if (type == "command") {
            ret.in = cmd.in;
            ret.out = cmd.out;
        } else {
            console.log("Unrecognized token: ", t);
        }

        return ret;
    });
}


async function syntaxForest(expr, options) {

    // chk options
    if (typeof options != "object")
        options = {};


    /* returns
    {
        token: "+",
        constant: true,
        args: [
            {
                token: "1",
                constant: true,
            },
            {
                token: "2",
                constant: true,
            }

        ],
    }
    */

    // split expr into lexical tokens 
    const tokens = options.tokens || lexer(expr);

    // 
    let stack = options.stack || [ ];

    // are we supposed to simplify subtree into leaf?
    // and is this subtree a constant-expression?
    function canSimp(token, stack) {
        if (!token.static)
            return false;
        for (let i = 0; i < cmds[token.token].in; i++)
            if (!stack[stack.length - 1 - i].constant)
                return false;
        return true;
    }

    // 
    function toNestedExpr(token) {
        if (!token)
            return token;
        if (token.type == "literal") {
            const v = JSON.parse(token.token);
            if (typeof v == "string")
                return v;
            else
                return token;
        } else if (token.type == "special" && token.token.startsWith("?{")) {
            return token.token.match(/\?{(.+)}/)[1];
        } else {
            return token;
        }
    }

    for (let token of tokens) {

        // recursively handle nested conds
        if (token.token.startsWith("?{")) {
            const expr = token.token.match(/\?{(.+)}/)[1];
            console.log("entering nested cond: ", token.token);
            token.token = `?{${await forestToCond(await syntaxForest(expr))}}`;
            console.log("adjusted nested cond:", token.token);
            stack.push(token);
            continue;
        }

        if (token.constant) {
            //console.log("const", token.token);
            stack.push(token);
        } else if (token.type == "command") {
            // eval = ignore this token and convert previous token to code
            if (token.token == "eval") {
                const arg = toNestedExpr(stack.pop());
                if (typeof arg == "string")
                    stack = await syntaxForest(arg, { stack });
                else
                    stack.push(arg);
            
            // convert to non-short circuit logic, we can optimize in *toCond()
            } else if (["and", "or"].includes(token.token)) {
                const v2 = toNestedExpr(stack.pop());
                const v1 = toNestedExpr(stack.pop());
                
                if (typeof v1 == "string")
                    stack = await syntaxForest(v1, { stack });
                else if (v1)
                    stack.push(v1);
                if (typeof v2 == "string")
                    stack = await syntaxForest(v2, { stack });
                else if (v2)
                    stack.push(v2);
                
                let args = [];
                let sv = stack.pop();
                if (sv) args.push(sv);
                sv = stack.pop();
                if (sv) args.push(sv);
                args = args.reverse();

                stack.push({
                    token: token.token == "and" ? "&&" : "||",
                    type: "command",
                    args,
                    constant: false,
                    static: true,
                });

            } else if (canSimp(token, stack)) {
                // console.log("simplifiying", token.token);
                let tmp = Array(cmds[token.token].in);
                for (let i = cmds[token.token].in; i > 0; i--)
                    tmp[i] = stack.pop();
                const expr = `${tmp.map(t => t.token).join(' ')} ${token.token}`;
                const out = await parse(expr);
                stack.push({
                    token: JSON.stringify(out.state.stack[out.state.stack.length - 1]),
                    constant: true,
                    type: "literal",
                    static: true,
                });

            } else {
                // assumes that all tokens return 1 value, even if they don't
                //    not sure if we will need to change this behavior in the future
                // console.log("not simplifiying", token.token);
                token.args = [];
                for (let i = 0; i < cmds[token.token].in; i++) {
                    const arg = stack.pop();
                    // if there isn't enough data for argument we just pull what we have
                    // i think this is ok as it makes certain nested conds work
                    if (arg)
                        token.args.push(arg);
                }
                token.args.reverse(); // :T
                stack.push(token);
            }
        } else {
            console.log("lexer invalid token?", token);
        }
    }


    return stack;
}

async function syntaxTree(condition) {

    const forest = await syntaxForest(condition);
    console.log({forest})
    return forest[forest.length - 1];
}

async function treeToCond(ast) {
    // regenerate as postfix

    // todo: logical operators add nested condition braces were optimal
    // todo: convert this logic to operate on syntax tree instead of using expressions
    const logic_ops = new Set([ "and", "or", "||", "&&" ]);

    if (logic_ops.has(ast.token)) {

        // shortcircuit logic is better
        if (ast.token == "||")
            ast.token = "or";
        else if (ast.token == "&&")
            ast.token = "and";

        if (ast.token == "and") {
            // if both were constant then it would have been optimized out
            const i = ast.args[0].constant ? 0 : ast.args[1].constant ? 1 : -1;
            const j = Number(!i);

            if (i < 0) {
                return `?{${await treeToCond(ast.args[0])}}?{${await treeToCond(ast.args[1])}}and`;
            } else {
                const cond = !!JSON.parse(ast.args[i].token);
                if (cond)
                    return await treeToCond(ast.args[j]);
                else
                    return "false";
            }
        } else if (ast.token == "or") {
            // if both were constant then it would have been optimized out
            const i = ast.args[0].constant ? 0 : ast.args[1].constant ? 1 : -1;
            const j = Number(!i);

            if (i < 0) {
                return `?{${await treeToCond(ast.args[0], true, true)}}?{${await treeToCond(ast.args[1], true, true)}}or`;
            } else {
                const cond = !!JSON.parse(ast.args[i].token);
                if (cond)
                    return "true";
                else
                    return await treeToCond(ast.args[j], true, true);
            }
        }

        // eval shouldn't exist
        // "1 2 +" eval
        if (ast.token == "eval" && tokenType(ast.args[0].token) == "literal" 
            && typeof(JSON.parse(ast.args[0].token) == "string"))
            return JSON.parse(ast.args[0].token);
        // ?{1 2 +} eval
        // 1 2 + eval
        else
            return await treeToCond(ast.args[0], true, true);
    }

    // exchange rate of USD to USD will always be 1.0
    if (ast.token == "exchange" && ast.args[1].token.toLowerCase() == '"usd"')
        return "1";

    // input sanitation to improve cache efficiency
    if (ast.token == "twitter_user" && ast.args[0].literal) {
        ast.args[0].token = ast.args[0].token.toLowerCase(); // all lower case
        ast.args[0].token = ast.args[0].token.replace('@', ''); // no @ signs
    }

    // optimize out div/mul by 1
    if (ast.token == '/' || ast.token == '*') {
        const i = ast.args.findIndex(a => a.token == 1);
        if (i > 0)
            return await treeToCond(ast.args[Number(!i)]);
    }

    let ret = "";

    // recursively generate from tree
    if (ast.args instanceof Array) {
        //console.log(ast.token, ":", ast.args);
        ret += (await Promise.all(ast.args.map(a => treeToCond(a)))).join(' ');

    }
    return (ret + ' ' + ast.token).trim();
}

async function forestToCond(forest) {
    const convTrees = forest.map(treeToCond);
    const exprs = await Promise.all(convTrees);
    return exprs.join(' ');

}

module.exports = {
    tokenType,
    lexer,
    syntaxTree,
    syntaxForest,
    treeToCond,
    forestToCond
};
