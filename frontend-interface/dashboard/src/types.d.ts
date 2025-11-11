interface IAuthContext {
    token: string | null
    identity?: {
        creationDate: string
        email: string
        emailValidated: number
        firstName: string
        lastName: string
        noEmailNotifs: number
        simulatorCashBalance: number
        username: string
    }
}

interface IApiConfig {
    url: string
    method?: 'POST' | 'PUT' | 'GET' | 'PATCH'
    body?: any
    token?: string | null
}

interface IApiResponse {
    status: number
    statusText: string
    message: string
    [key: string]: any
}

interface IApiDescribeUserResponse extends IApiResponse {
    creationDate: string
    email: string
    emailValidated: number
    firstName: string
    lastName: string
    noEmailNotifs: number
    simulatorCashBalance: number
    username: string
}
