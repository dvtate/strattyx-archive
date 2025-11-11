interface IApiTemplate {
    title: string;
    subtitle: string | null;
    form: string;
    code: string;
}

interface IApiParameter {
    name: string;
    choice: 'freeform'|'single'|'multiple'|'symbol'|'twitter-user';
    tooltip?: string
    freeformConstraints: TApiParameterConstraint[];
    transformations: TApiTransformation[];
    choiceOptions?: React.OptionHTMLAttributes<HTMLOptionElement>[];
}

type TApiParameterConstraint = 'number'|'integer'|'positive'|'no-spaces';

type TApiTransformation = 'lower-case'|'upper-case'|'remove-@'|'escape-json';

interface IApiFormResponse {
    template: IApiTemplate;
    parameters: IApiParameter[];
}
