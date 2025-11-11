const fs = require('fs');
const proc = require('child_process');
const debug = require("debug")("frontend:devops");
const { env, devopsToken } = require("../../globals");

/*
body = {
    object_kind: 'push',
    event_name: 'push',
    before: '7ec0fc43868600a7e363fc0e7c19b7d218082ae4',
    after: '87e8b4dd7f5d3feb0b4989a81c9281168a8d3f16',
    ref: 'refs/heads/master',
    checkout_sha: '87e8b4dd7f5d3feb0b4989a81c9281168a8d3f16',
    message: null,
    user_id: 4133473,
    user_name: 'Ricardo Basto',
    user_username: 'rbasto',
    user_email: '',
    user_avatar: 'https://secure.gravatar.com/avatar/57c0ab0ae3184cbbb08f4a962d3064c6?s=80&d=identicon',
    project_id: 12793331,
    project: {
        id: 12793331,
        name: 'Frontend Interface',
        description: 'provides api endpoints that make the frontend work.\r\n' +
            'mediates database access. ',
        web_url: 'https://gitlab.com/strattyx-group/frontend-interface',
        avatar_url: null,
        git_ssh_url: 'git@gitlab.com:strattyx-group/frontend-interface.git',
        git_http_url: 'https://gitlab.com/strattyx-group/frontend-interface.git',
        namespace: 'Strattyx-dev',
        visibility_level: 0,
        path_with_namespace: 'strattyx-group/frontend-interface',
        default_branch: 'master',
        ci_config_path: null,
        homepage: 'https://gitlab.com/strattyx-group/frontend-interface',
        url: 'git@gitlab.com:strattyx-group/frontend-interface.git',
        ssh_url: 'git@gitlab.com:strattyx-group/frontend-interface.git',
        http_url: 'https://gitlab.com/strattyx-group/frontend-interface.git'
    },
    commits: [
        {
            id: '87e8b4dd7f5d3feb0b4989a81c9281168a8d3f16',
            message: 'Added Manual Trade Approval to React app\n',
            timestamp: '2019-09-27T20:53:23Z',
            url: 'https://gitlab.com/strattyx-group/frontend-interface/commit/87e8b4dd7f5d3feb0b4989a81c9281168a8d3f16',
            author: [Object],
            added: [Array],
            modified: [Array],
            removed: [Array]
        }
    ],
    total_commits_count: 1,
    push_options: {},
    repository: {
        name: 'Frontend Interface',
        url: 'git@gitlab.com:strattyx-group/frontend-interface.git',
        description: 'provides api endpoints that make the frontend work.\r\n' +
            'mediates database access. ',
        homepage: 'https://gitlab.com/strattyx-group/frontend-interface',
        git_http_url: 'https://gitlab.com/strattyx-group/frontend-interface.git',
        git_ssh_url: 'git@gitlab.com:strattyx-group/frontend-interface.git',
        visibility_level: 0
    }
};
*/

module.exports = (req, res) => {
    const gitlabToken = req.get("X-Gitlab-Token");
    res.send("success"); // no need to wait anything to be done; GitLab appreciates it

    if (gitlabToken !== devopsToken) return debug("ERROR: DevOps request received, but secret token mismatch!");

    const { event_name, ref, project } = req.body;
    const { path_with_namespace } = project;
    debug("Received DevOps request: %s %s %s", event_name, path_with_namespace, ref);

    if (env !== "staging") return debug("INFO: Ignoring DevOps message: %s is not a target env", env);
    if (event_name !== "push") return debug("INFO: Ignoring DevOps message: Not a push request");
    if (ref !== "refs/heads/master") return debug("INFO: Ignoring DevOps message: Not the master branch");

    const [, path] = path_with_namespace.split('/');
    if (!fs.existsSync(`../${path}`))
        return debug("INFO: Ignoring DevOps message: project not present in this server");
    if (!fs.existsSync("../devops.sh"))
        return debug("ERROR: script ../devops.sh is not present");

    debug("Refreshing code @ %s", path);
    proc.execFileSync("../devops.sh", [path], { stdio: 'inherit' });
}
