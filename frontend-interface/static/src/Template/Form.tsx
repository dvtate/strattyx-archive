import React, { useCallback, useState, useEffect, FormEvent } from 'react';
import { ReactComponent as Calc } from './calc.svg';
import { basename } from '../globals';

const catAllLabel = 'All';
const catOtherLabel = 'Other';

const getBlocks = (text: string): IFormField[][] =>
    text.split("\n").map(t => getFields(t));

const getFields = (text: string): IFormField[] => {
    let positions: IFormField[] = [];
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

const stringify = {
    'any': (v: any) => JSON.stringify(v),
    'boolean': (v: any) => Boolean(v).toString(),
    'number': (v: any) => Number(v).toString(),
    'string': (v: any) => JSON.stringify(v.toString()),
    'object': (v: any) => JSON.stringify(v),
    'array': (v: any) => JSON.stringify(v),
    'null': () => 'null'
}

const substitute = (code: string, p: IApiParameter, values: IParameterValue[]): string => {
    const value = values.find(v => v.name === p.name);
    if (!value) return code;
    const func = (stringify as any)[p.returns] || stringify.any;
    return code.replace(`{{${p.name}}}`, func(value.value));
}

const getTransformedValues = (parameters: IApiParameter[]) =>
    parameters.reduce(getValue, []);

const getValue = (values: IParameterValue[], p: IApiParameter): IParameterValue[] => {
    const control = document.getElementById(`formParam${p.name}`) as HTMLElement;
    if (!control) return values;
    const valueField = p.input.customHtmlElementValueAttr || 'value';
    const rawValue = (control as any)[valueField];
    if (rawValue !== null && rawValue !== undefined) {
        const value = applyTransformations(rawValue, p.input.transformations);
        values.push({ name: p.name, value });
    }
    return values;
}

const applyTransformations = (value: string, transformations: TApiTransformation[]) =>
    transformations
        ? transformations.reduce(transform, value)
        : value;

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
    const error = p.input.constraints
        ? p.input.constraints.reduce((error, constraint) =>
            error || validateInput(value.value, constraint), undefined as string | undefined)
        : undefined;
    return { parameterName: p.name, error };
}

const validateInput = (value: string, p: TApiParameterConstraint) => {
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
    const [template, setTemplate] = useState<ITemplateResponse>();
    const [operators, setOperators] = useState<IOperatorState>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState();
    const [validationErrors, setValidationErrors] = useState<IValidationResult[]>();
    const [saving, setSaving] = useState(false);
    const [selectedField, setSelectedField] = useState<IApiParameter>();
    const [category, setCategory] = useState(catAllLabel);
    const [selectedOperator, setSelectedOperator] = useState<IOperator>();

    const getTemplate = async (templateId: number) => {
        const getOperators = async () => {
            try {
                const resp = await fetch("/lang/operators/list");
                const json = await resp.json();
                if (json.message && typeof json.message === "string") {
                    return setError(json.message);
                }
                const ops: IOperator[] = Object.keys(json).map(k => {
                    json[k].name = k;
                    return json[k];
                }).filter(op => !op.hidden);
                const newOps = {
                    ops,
                    categories: ops
                        .map(o => o.category)
                        .filter(c => Boolean(c))
                        .sort()
                        .filter((current, idx, list) => idx === 0 ? true : current !== list[idx - 1])
                        .concat(catOtherLabel, catAllLabel),
                }
                setOperators(newOps);
            } catch (e) {
                setError(e.message);
            }
        };

        setLoading(true);
        setError(undefined);
        const resp = await fetch(`/form/${templateId}`);
        const text = await resp.text();
        let json: IApiTemplateResponse | undefined;
        try {
            json = JSON.parse(text);
        } catch (e) { /* */ }
        setLoading(false);
        if (resp.status !== 200 || !json) {
            return setError((json && json.message) || text || resp.statusText);
        }

        const { template, parameters } = json;
        const fields = getBlocks(template.form);
        setTemplate({ template, parameters, fields });
        getOperators();
    };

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
        if ((window as any).ReactNativeWebView) {
            (window as any).ReactNativeWebView.postMessage(code);
        } else {
            window.postMessage(code, '*');
        }
        console.log(code);
    }, [template]);

    const handleOpCategoryChange = useCallback((e: React.FormEvent<Element>) => {
        setSelectedOperator(undefined);
        setCategory((e.target as any).value)
    }, []);

    const handleOpChange = useCallback((e: React.FormEvent<Element>) => {
        if (!operators) return;
        const opName: string = (e.target as any).value;
        const op = operators.ops.find(o => o.name === opName);
        setSelectedOperator(op);
    }, [operators]);
    const handleOpAdd = useCallback(() => {
        if (!template || !selectedOperator || !selectedField) return setSelectedField(undefined);
        const fieldName = selectedField.name;
        const newTemplate = Object.assign({}, template.template);
        const subForm = selectedOperator.template.replace(/{{(\S+?)}}/g, (_, args) => `{{${fieldName}_${args}}}`);
        const subCode = selectedOperator.syntax.replace(/{{(\S+?)}}/g, (_, args) => `{{${fieldName}_${args}}}`);
        newTemplate.form = newTemplate.form.replace('{{' + fieldName + '}}', subForm);
        newTemplate.code = newTemplate.code.replace('{{' + fieldName + '}}', subCode);
        const fields = getBlocks(newTemplate.form);
        const operatorParameters = Object.keys(selectedOperator.params).map(paramName => {
            const param = selectedOperator.params[paramName];
            return { name: `${fieldName}_${paramName}`, tooltip: param.tooltip, returns: param.returns, input: param.input };
        });
        const newParameters = template.parameters.filter(p => p.name !== fieldName).concat([...operatorParameters]);
        setTemplate({ template: newTemplate, parameters: newParameters, fields });
        setSelectedField(undefined);
    }, [selectedOperator, selectedField, template]);

    const handleChange = useCallback(() => setValidationErrors(undefined), []);

    useEffect(() => void getTemplate(templateId), [templateId]);

    if (loading) return <span>Please wait...</span>
    if (error) return <span>Error loading form: {error}</span>

    return (
        <div className="Form">
            <form onSubmit={handleSubmit}>
                {template && template.fields.map((block, idxBlock) =>
                    <table key={idxBlock} style={{ width: "100%", display: "table" }}><tbody ><tr>
                        {block.map((f, idx) => {
                            let jsx;
                            let error;
                            if (f.type === "input") {
                                const parameter = template.parameters.find(p => p.name === f.value);
                                if (!parameter) return <td key={idx} className="InlineError">{f.value}</td>
                                const validationResult = validationErrors && validationErrors.find(e => e.parameterName === parameter.name);
                                error = validationResult && validationResult.error;
                                const className = error ? "Error" : "";
                                const elementId = `formParam${parameter.name}`;
                                if (parameter.input.customHtmlElement) {
                                    if (!parameter.input.customHtmlElementAttrs) parameter.input.customHtmlElementAttrs = {};
                                    parameter.input.customHtmlElementAttrs.id = elementId;
                                    if (className) parameter.input.customHtmlElementAttrs.className = parameter.input.customHtmlElementAttrs.className + ' ' + className;
                                    jsx = React.createElement(parameter.input.customHtmlElement, parameter.input.customHtmlElementAttrs);
                                } else if (parameter.input.type === "single" || parameter.input.type === "dropdown") {
                                    jsx = <select id={elementId} onChange={handleChange}
                                        title={parameter.tooltip} disabled={saving} className={className}>
                                        {parameter.input.options && parameter.input.options.map((o, optIdx) =>
                                            <option key={optIdx} label={o.label} value={o.value} title={o.title} unselectable={o.unselectable} />
                                        )}
                                    </select>
                                } else if (parameter.input.type === "symbol") {
                                    jsx = <input id={elementId} className={className} onChange={handleChange}
                                        placeholder={parameter.tooltip} title={parameter.tooltip} disabled={saving} />
                                } else { // any, disabled, freeform, or unknown
                                    jsx = <div className="ExpressionWrapper">
                                        <input id={elementId} className={className} onChange={handleChange}
                                            placeholder={parameter.tooltip} title={parameter.tooltip} disabled={saving || parameter.input.type === "disabled"} />
                                        <Calc className="ExpressionIcon" onClick={() => setSelectedField(parameter)} />
                                    </div>
                                }
                            } else {
                                jsx = <span className="Stmt">{f.value}</span>
                            }
                            return <td key={idx} style={{ textAlign: "center" }}>{jsx}<div className={error ? "InlineError" : "NoError"}>{error}</div></td>
                        })}
                    </tr></tbody></table>
                )}
                <button disabled={saving}>
                    {template && <img src={`${basename}/saving.gif`} className={saving ? "Spinner Show" : "Spinner"} alt="saving..." />}
                    Save
                </button>
            </form>
            <div className="OperatorsModal" style={selectedField ? undefined : { display: "none" }}>
                <div className="OperatorsModalBackdrop" onClick={() => setSelectedField(undefined)} />
                <div className="OperatorsSelection">
                    <h2>Add Complex Expression</h2>
                    <div className="OperatorsModalClose" onClick={() => setSelectedField(undefined)}>ⓧ</div>
                    <select onChange={handleOpCategoryChange}>
                        {operators && operators.categories.map(c =>
                            <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select onChange={handleOpChange}>
                        <option>(select one)</option>
                        {operators && operators.ops
                            .filter(o => category === catAllLabel // showing All
                                || o.category === category // or category matches
                                || (!o.category && category === catOtherLabel)) // or showing Other and this is "other"
                            .map(o => <option key={o.name} value={o.name}>{o.title || o.name}</option>)}
                    </select>
                    <div>
                        <label>Expression:</label>
                        <div className="OperatorsModalExpression">{selectedOperator && selectedOperator.template}</div>
                    </div>
                    <button onClick={handleOpAdd}>{selectedOperator ? "Add" : "Cancel"}</button>
                </div>
            </div>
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

interface ITemplateResponse {
    template: IApiTemplate
    parameters: IApiParameter[]
    fields: IFormField[][]
}

interface IParameterValue {
    name: string
    value: string
}

interface IValidationResult {
    parameterName: string
    error?: string
}

interface IApiError {
    message: string
}

type IApiTemplateResponse = ITemplateResponse & IApiError

interface IOperator {
    name: string
    title: string
    subtitle: string
    in: number
    out: number
    dynamic: boolean
    params: {
        [name: string]: IApiParameter
    },
    category: string
    template: string
    syntax: string
    returns: TReturnType
    tests: unknown
}

interface IOperatorState {
    ops: IOperator[]
    categories: string[]
}

export default Form;
