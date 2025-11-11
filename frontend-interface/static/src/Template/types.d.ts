interface IApiTemplate {
    title: string;
    subtitle: string | null;
    form: string;
    code: string;
}

interface IApiParameter {
    name: string;
    returns: TReturnType;
    tooltip?: string;
    input: {
        constraints: TApiParameterConstraint[];
        transformations: TApiTransformation[];
        options?: React.OptionHTMLAttributes<HTMLOptionElement>[];
        type: 'any'|'single'|'dropdown'|'multiple'|'symbol'|'twitter-user'|'disabled';
        customHtmlElement: string | null;
        customHtmlElementAttrs: any;
        customHtmlElementValueAttr: string | null;
    }
}

type TReturnType = 'any'|'boolean'|'number'|'string'|'object'|'array'|'null';

type TApiParameterConstraint = 'number'|'integer'|'positive'|'no-spaces';

type TApiTransformation = 'lower-case'|'upper-case'|'remove-@'|'escape-json';

interface IApiFormResponse {
    template: IApiTemplate;
    parameters: IApiParameter[];
}
