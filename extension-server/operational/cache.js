const request = require("request-promise-native");

let cache = {
/*
    extensionId: {
        stack: stack.toString()
    },
*/
};

let cacheUsed = {
    // ... maybe use for tracking cache usage ?
}

// we need to also track extensions to see how they use cache
// some of them will generally be used with random data from other sources 
// and won't be easily cached

// we should probably flag extensions so that they're not
function preCache() {
    
}


module.exports = {
    cache, preCache
};