# Strategy Condition Expressions Proposal

## Overview:
- The strategy condition expressions will be parsed by a very simple stack-based interpreter (expanding upon an RPN calculator)
- Implemented similar system

Pros | Cons
--|--
Performant (low overhead) | Micro-optimization can be somewhat more difficult
conditions can be parsed in `async`/`Promise.all()` | Not actually event-driven
scalable & room for growth | potentially less efficient for simple event driven conditions
can be optimized | can be hard to optimize
fast to implement |
easy to store in database |

## Difficulty/Time Investment:
Here are my estimates for time investment requirements, based on experience implementing a similar system.

 Complexity | Done? |Time		| to Implement
------------|-------|-----------|---------
medium		| no    |day(s)     | convert to a human readable (NL) equivalent
easy	    | yes   | <20min	| interpreter (<100 lines)
undefined   | never	| unending  | implement api microservices used by commands (unavoidable grunt work)
easy	    | some  |<30min/cmd | implement commands used by interpreter
medium		| no    | day(s)	| send relevant data to user via notifs. (ie- urls)
medium		| no    | day(s)    | chron to process all users' strategies
hard        | some  | unending  | parallel code for handeling strategy previews

## Postfix Syntax Crash Course
Postfix is another name for RPN. The mathematical syntax in which the operator comes after the operand. Thus, `1 + 2` becomes `1 2 +`. One of it's key strengths is that order of operations don't matter and there is no need for parentheses (ie - `(1 + 2) * 5` becomes `1 2 + 5 *`). The reason I've chosen to use it here is that **it's easy for computers to interpret**. For this application of course there will have to be additional operators however the basic syntax will remain the same

## Implementation:
- dictionary of operators mapping to relevant data sources
- condition string is tokenized (spaces, protecting strings)
- if token isn't in the operator dictionary, call `JSON.parse(token)`
- commands will work by modifying the expression state
	+ `state: { stack: [temp data for parse], resolution: [relevant info to send to user] }`
- If this quick summary isn't deep enough, I've implemented a similar system [here (interpreter)](https://github.com/dvtate/corki/blob/master/sam/auto_roles/condition.js) (minor changes would be needed)

## Expansion:
- Adding new features should be easy to do by adding new commands/operators
- Can process arbitrarily complex conditions
- Room for later optimizations

## Documentation
It should be fairly easy to document the language that evolves from such a system. likely taking no more than 45secs per operator to completely document the language.
- For each operator document:
	- what it does
	- arguments (types, what they do, order, etc.)
	- return value (what pushes to stack)
