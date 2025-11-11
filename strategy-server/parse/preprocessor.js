const tokenizer = require("./tokenizer");

// perhaps in future we add ppc macros or sth that need to be processed before parseing
module.exports.rt = (cond, strategy) => {
    const tokens = tokenizer(cond);
    let uid = 0;
    return tokens.map(t => {
        if (t[0] == '_') {
            if (t == "_stoploss")
                return `${strategy.strategyId} stoploss`;
            if (t == "_s_id")
                return `"${strategy.strategyId}"`;
            if (t == "_u_id")
                return `"${strategy.strategyId}-${uid++}"`;
            
            if (t.startsWith("?{")) {
                const expr = t.match(/\?{(.+)\}/)[1];
                return `?{${module.exports.rt(expr, strategy)}}`;
            }
            
            // put top n elements of stack into an array
            if (t.startsWith("_stk_to_arr:")) {
                let n = t.split(':')[1];
                t = '[]';
                for (;n > 0; n--)
                    t += ' ~=';
                return t;
            }
            return t;
        }

        return t;
    }).join(' ');
};

// timeline preprocessor
module.exports.tl = (cond, body) => {

    cond = (function tlpp(cond) {
        let tokens = tokenizer(cond);

        const alternatives = {
            "or" : "||",
            "and" : "&&",
            "eval" : "",
        };
        
        return tokens.map(t => {
            t = t.trim();
            // replace short circuit logic
            if (alternatives[t])
                return alternatives[t];
            
            // unnest conditions
            if (t.startsWith("?{")) {
                const expr = t.match(/\?{(.+)\}/)[1];
                return module.exports.tl(expr, strategy);
            }

            return t;
        }).join(' ');
    })(cond);

    const tokens = tokenizer(cond);
    return tokens.map(t => {
        if (t[0] == '_') {
            if (t == "_stoploss")
                return '0';
            if (t == "_s_id")
                return '0';
            if (t == "_u_id")
                return '0-' + (uid++);

            // put top n elements of stack into an arrays
            if (t.startsWith("_stk_to_arr:")) {
                let n = t.split(':')[1];
                t = '[]';
                for (;n > 0; n--)
                    t += ' ~=';
                return t;
            }

            return t;
        }
        return t;
    }).join(' ');

};

// some PPC macros to make frontend simpler
module.exports.store = (cond) => {
    const tokens = tokenizer(cond);
    return tokens.map(t => {

        // put top n elements of stack into an arrays
        if (t.startsWith("_stk_to_arr:")) {
            let n = t.split(':')[1];
            t = '[]';
            for (;n > 0; n--)
                t += " ~=";
            return t;
        }
        
        // convert twitter_user to extension
        if (t == "twitter_user")
            return "[] ~= 10 ext";

        // 
        if (t.startsWith("?{")) {
            const expr = t.match(/\?{(.+)\}/)[1];
            return `?{${module.exports.store(expr, strategy)}}`;
        }
    
        return t;
    }).join(' ');

};

// during optimization phase
module.exports.compress = (cond) => {
    return cond;
};