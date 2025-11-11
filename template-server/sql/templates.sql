INSERT INTO templates (templateId, title, subtitle, form, code) VALUES
    (1, 'Price',
    'When the price of an equity reaches a certain value',
    'When the price of...\n{{Symbol}}\ngoes...\n{{Comparison}}\n${{Value}}',
    'now {{Symbol}} price {{Value}} {{Comparison}} eval'
    );

INSERT INTO templateParameters (templateId, name, tooltip, choice, freeformConstraints, transformations, choiceOptions) VALUES
    (1, 'Symbol', 'Select an equity symbol', 'symbol', null, 'lower-case', null),
    (1, 'Comparison', 'Should price be above or below sepecified value?', 'single', null, null, '[{ "label": "Above", "value": ">" },{ "label": "Below", "value": "<" }]'),
    (1, 'Value', 'Unit Price in USD for comparison', 'freeform', 'number,positive', null, null);

INSERT INTO templates (templateId, title, subtitle, form, code) VALUES
    (2, 'Test',
    'Several different transformations and constraints',
    'Enter email address...{{Email}}and your age...{{Age}}and your first name{{FirstName}}and choose one{{Expression}}',
    'email is {{Email}} age is {{Age}} name is {{FirstName}} eval {{Expression}}'
    );

INSERT INTO templateParameters (templateId, name, tooltip, choice, freeformConstraints, transformations, choiceOptions) VALUES
    (2, 'Email', 'someone@example.com', 'freeform', 'no-spaces', 'lower-case,remove-@', null),
    (2, 'Age', 'in years', 'freeform', 'positive,integer', null, null),
    (2, 'FirstName', 'first only', 'freeform', 'no-spaces', 'upper-case', null),
    (2, 'Expression', 'pick one', 'single', null, null, '[{ "label": "Age+Name", "value": "{{Age}}+{{FirstName}} concat" }, { "label": "Name+Age", "value": "{{FirstName}}+{{Age}} concat" }]');
