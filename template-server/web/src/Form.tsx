import React, { useCallback, useState, useEffect, FormEvent } from 'react';
import './App.css';

const getFields = (text: string): IFormField[] => {
    const positions: IFormField[] = [];
    const textLength = text.length;
    let start = 0;
    while (start < textLength) {
        const isInput = text.substr(start, 2) === "{{";
        let endField = text.indexOf(isInput ? "}}" : "{{", start + 1);
        if (endField === -1) {
            endField = textLength;
        } else if (isInput) {
            endField += 2;
        };
        if (isInput) {
            positions.push({
                type: "input",
                value: text.substring(start + 2, endField - 2),
            });
        } else {
            positions.push({
                type: "text",
                value: text.substring(start, endField),
            });
        }
        start = endField;
    }
    return positions;
}

const substituteVariables = (code: string, parameters: IApiParameter[], values: IParameterValue[]) =>
    parameters.reduce((curCode, p) => substitute(curCode, p, values), code);

const substitute = (code: string, p: IApiParameter, values: IParameterValue[]): string => {
    const value = values.find(v => v.name === p.name);
    if (!value) return code;
    return code.replace(`{{${p.name}}}`, value.value);
}

const getTransformedValues = (parameters: IApiParameter[]) =>
    parameters.reduce(getValue, []);

const getValue = (values: IParameterValue[], p: IApiParameter): IParameterValue[] => {
    const control = document.getElementById(`formParam${p.name}`) as HTMLInputElement;
    if (!control) return values;
    const value = applyTransformations(control.value, p.transformations);
    values.push({ name: p.name, value });
    return values;
}

const applyTransformations = (value: string, transformations: TApiTransformation[]) =>
    transformations.reduce(transform, value);

const transform = (v: string, t: TApiTransformation): string => {
    if (t === "escape-json") {
        return JSON.stringify(v);
    } else if (t === "lower-case") {
        return v.toLowerCase();
    } else if (t === "upper-case") {
        return v.toUpperCase();
    } else if (t === "remove-@") {
        return v.replace(/@/g, '');
    } else {
        return v
    }
}

const validateConstraints = (parameters: IApiParameter[], values: IParameterValue[]) =>
    parameters.filter(err => Boolean(err)).map(p => validateParameter(p, values));

const validateParameter = (p: IApiParameter, values: IParameterValue[]): IValidationResult => {
    const value = values.find(v => v.name === p.name);
    if (!value) return { parameterName: p.name, error: "Could not read input" }
    const error = p.freeformConstraints.reduce((error, constraint) =>
        error || validateInput(value.value, error, constraint), undefined as string | undefined);
    return { parameterName: p.name, error };
}

const validateInput = (value: string, error: string | undefined, p: TApiParameterConstraint) => {
    if (p === "integer" || p === "number" || p === "positive") {
        const n = Number(value);
        if (isNaN(n) || !Number.isFinite(n)) return "Input must be a number";
    }
    if (p === "integer") {
        const n = Number(value);
        if (Math.floor(n) !== n) return "Input must be an integer";
    } else if (p === "positive") {
        const n = Number(value);
        if (n <= 0) return "Input must be a positive number";
    } else if (p === "no-spaces") {
        if (value.indexOf(' ') >= 0) return "Input cannot contain spaces"
    }
    return;
}

const Form: React.FC<IFormProps> = ({ templateId }) => {
    const [template, setTemplate] = useState<ITemplateState>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState();
    const [validationErrors, setValidationErrors] = useState<IValidationResult[]>();
    const [saving, setSaving] = useState(false);

    const getTemplate = async (templateId: number) => {
        setLoading(true);
        setError(undefined);
        const resp = await fetch(`/api/form/${templateId}`);
        let json;
        try {
            json = await resp.json();
        } catch (e) { /* */ }
        setLoading(false);
        if (resp.status !== 200 || !json) {
            return setError((json && json.message) || await resp.text() || resp.statusText);
        }

        const { template, parameters } = json;
        const fields = getFields(template.form);
        setTemplate({ template, parameters, fields });
    }

    const handleSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        if (!template) return;
        const values = getTransformedValues(template.parameters);
        const errors = validateConstraints(template.parameters, values);
        if (errors.find(e => Boolean(e.error))) return setValidationErrors(errors);

        let code = '';
        let newCode = template.template.code;
        let maxRecursion = 32;
        do {
            code = newCode;
            newCode = substituteVariables(code, template.parameters, values);
            maxRecursion++;
        } while (code !== newCode && maxRecursion);
        setSaving(true);
        window.postMessage(code, '*');
        console.log(code);
    }, [template]);

    const handleChange = useCallback(() => setValidationErrors(undefined), []);

    useEffect(() => void getTemplate(templateId), [templateId]);

    if (loading) return <span>Please wait...</span>
    if (error) return <span>Error loading form: {error}</span>

    console.log(validationErrors);
    return (
        <div className="Form">
            <form onSubmit={handleSubmit}>
                {template && template.fields.map((f, idx) => {
                    let jsx;
                    let error;
                    if (f.type === "input") {
                        const parameter = template.parameters.find(p => p.name === f.value);
                        if (!parameter) return <span style={{ color: "#f00" }}>{f.value}</span>
                        const validationResult = validationErrors && validationErrors.find(e => e.parameterName === parameter.name);
                        error = validationResult && validationResult.error;
                        const className = error ? "Error" : "";
                        if (parameter.choice === "single") {
                            jsx = <select id={`formParam${parameter.name}`} onChange={handleChange}
                                title={parameter.tooltip} disabled={saving} className={className}>
                                {parameter.choiceOptions && parameter.choiceOptions.map((o, optIdx) =>
                                    <option key={optIdx} label={o.label} value={o.value} title={o.title} unselectable={o.unselectable} />
                                )}
                            </select>
                        } else if (parameter.choice === "symbol") {
                            jsx = <input id={`formParam${parameter.name}`} className={className} onChange={handleChange}
                                placeholder={parameter.tooltip} title={parameter.tooltip} disabled={saving} />
                        } else { // freeform or unknown
                            jsx = <input id={`formParam${parameter.name}`} className={className} onChange={handleChange}
                                placeholder={parameter.tooltip} title={parameter.tooltip} disabled={saving} />
                        }
                    } else {
                        jsx = <span className="Stmt">{f.value}</span>
                    }
                    return <div key={idx}>{jsx}<div className={error ? "InlineError" : "NoError"}>{error}</div></div>
                })}
                <button disabled={saving}>
                    {template && <img src="/saving.gif" className={saving ? "Spinner Show" : "Spinner"} alt="saving..." />}
                    Save
                </button>
            </form>
        </div>
    );
}

interface IFormProps {
    templateId: number
}

interface IFormField {
    type: "text" | "input"
    value: string
}

interface ITemplateState {
    template: IApiTemplate
    parameters: IApiParameter[]
    fields: IFormField[]
}

interface IParameterValue {
    name: string
    value: string
}

interface IValidationResult {
    parameterName: string
    error?: string
}

export default Form;
