
function tok(expr) {
    let i = 0, prev = 0, ret = [];

    while (i < expr.length) {
        // recursion is lame but i'm lazy and this works
        // could be optimized using procedural approach (or native gyp)

        //
        const endStr = () => {
            function isEscaped(e, i){
                let bs = 0;
                while (e[--i] == '\\')
                    bs++;
                return bs % 2;
            }
            while (++i < expr.length) {
                //console.log("str: ", i, expr[i], isEscaped(expr, i));
                if (expr[i] == '"' && !isEscaped(expr, i))
                    break;
            }
        }
        const endCond = () => {
            i++;
            while (++i < expr.length) {
                if (expr[i] == '?' && expr[i + 1] == '{')
                    endCond();
                else if (expr[i] == '{')
                    endObj();
                else if (expr[i] == '[')
                    endArr();
                else if (expr[i] == '"')
                    endStr();
                else if (expr[i] == '}')
                    return i;

            }
        }

        const endObj = () => {
            while (++i < expr.length)
                if (expr[i] == '?' && expr[i + 1] == '{')
                    endCond();
                else if (expr[i] == '{')
                    endObj();
                else if (expr[i] == '[')
                    endArr();
                else if (expr[i] == '"')
                    endStr();
                else if (expr[i] == '}')
                    return i;
        }

        const endArr = () => {
            while (++i < expr.length)
                if (expr[i] == '?' && expr[i + 1] == '{')
                    endCond();
                else if (expr[i] == '{')
                    endObj();
                else if (expr[i] == '[')
                    endArr();
                else if (expr[i] == '"')
                    endStr();
                else if (expr[i] == ']')
                    return i;
        }

        // generic space delmited operator/literal
        if (expr[i] == ' ') {
            if (prev != i)
                ret.push(expr.substring(prev, i));
            while (expr[i] == ' ' && i < expr.length)
                i++;
            prev = i;
            continue;
        }
        // ?{ } nested conditions
        // get converted into strings
        if (expr[i] == '?' && expr[i + 1] == '{') {
            endCond();
            ret.push(expr.substring(prev, ++i));
            prev = i;
            continue;
        }

        // json
        if (expr[i] == '{') {
            endObj();
            ret.push(expr.substring(prev, ++i));
            prev = i;
            continue;
        }
        // arrays, json
        if (expr[i] == '[') {
            endArr();
            ret.push(expr.substring(prev, ++i));
            prev = i;
            continue;
        }
        if (expr[i] == '"') {
            endStr();
            ret.push(expr.substring(prev, ++i));
            prev = i;
            continue;
        }
        i++;
    }

    ret.push(expr.substring(prev, i));

    return ret;

}


module.exports = tok;
