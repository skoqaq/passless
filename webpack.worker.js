const config = {
    mode: 'production',
    entry: './index.js',
    output: {
        path: `${__dirname}/dist/`,
        filename: "index.worker.js"
    },
    resolve: {
        fallback: {
            "crypto": false
        }
    },
    optimization: {
        minimize: true
    }
};

module.exports = config;