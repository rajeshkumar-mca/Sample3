(() => {
    const MAX_DIGITS = 14;

    const state = {
        current: "0",
        previous: null,
        operator: null,
        lastOperand: null,
        lastOperator: null,
        waitingForNext: false,
        error: false,
    };

    const outputEl = document.getElementById("output");
    const expressionEl = document.getElementById("expression");
    const operatorButtons = document.querySelectorAll("[data-operator]");

    function formatResult(num) {
        if (!Number.isFinite(num)) {
            return null;
        }
        const rounded = Number(num.toPrecision(12));
        if (Math.abs(rounded) >= 1e12 || (rounded !== 0 && Math.abs(rounded) < 1e-8)) {
            return rounded.toExponential(6).replace(/\.?0+e/, "e");
        }
        return String(rounded);
    }

    function calculate(a, operator, b) {
        switch (operator) {
            case "+":
                return a + b;
            case "-":
                return a - b;
            case "×":
                return a * b;
            case "÷":
                return b === 0 ? NaN : a / b;
            default:
                return b;
        }
    }

    function clearAll() {
        state.current = "0";
        state.previous = null;
        state.operator = null;
        state.lastOperand = null;
        state.lastOperator = null;
        state.waitingForNext = false;
        state.error = false;
        render();
    }

    function inputDigit(digit) {
        if (state.error) {
            clearAll();
        }
        if (state.waitingForNext) {
            state.current = digit;
            state.waitingForNext = false;
        } else if (state.current === "0") {
            state.current = digit;
        } else if (state.current.replace(/[-.]/g, "").length < MAX_DIGITS) {
            state.current += digit;
        }
        render();
    }

    function inputDecimal() {
        if (state.error) {
            clearAll();
        }
        if (state.waitingForNext) {
            state.current = "0.";
            state.waitingForNext = false;
            render();
            return;
        }
        if (!state.current.includes(".")) {
            state.current += ".";
            render();
        }
    }

    function backspace() {
        if (state.error) {
            clearAll();
            return;
        }
        if (state.waitingForNext) {
            return;
        }
        if (state.current.length <= 1 || (state.current.length === 2 && state.current.startsWith("-"))) {
            state.current = "0";
        } else {
            state.current = state.current.slice(0, -1);
        }
        render();
    }

    function toggleSign() {
        if (state.error || state.current === "0") {
            return;
        }
        state.current = state.current.startsWith("-")
            ? state.current.slice(1)
            : `-${state.current}`;
        render();
    }

    function applyPercent() {
        if (state.error) {
            return;
        }
        const value = Number(state.current);
        const result = state.previous !== null && state.operator
            ? (state.previous * value) / 100
            : value / 100;
        const formatted = formatResult(result);
        if (formatted === null) {
            setError();
            return;
        }
        state.current = formatted;
        render();
    }

    function setError() {
        state.current = "Error";
        state.previous = null;
        state.operator = null;
        state.lastOperand = null;
        state.lastOperator = null;
        state.waitingForNext = true;
        state.error = true;
        render();
    }

    function chooseOperator(nextOperator) {
        if (state.error) {
            return;
        }
        const currentValue = Number(state.current);

        if (state.operator && !state.waitingForNext) {
            const result = calculate(state.previous, state.operator, currentValue);
            const formatted = formatResult(result);
            if (formatted === null) {
                setError();
                return;
            }
            state.current = formatted;
            state.previous = Number(formatted);
        } else {
            state.previous = currentValue;
        }

        state.operator = nextOperator;
        state.waitingForNext = true;
        state.lastOperand = null;
        state.lastOperator = null;
        render();
    }

    function evaluate() {
        if (state.error) {
            return;
        }
        if (state.operator) {
            const right = Number(state.current);
            const left = state.previous;
            const op = state.operator;
            const result = calculate(left, op, right);
            const formatted = formatResult(result);
            if (formatted === null) {
                setError();
                return;
            }
            expressionEl.textContent = `${left} ${op} ${right} =`;
            state.current = formatted;
            state.previous = null;
            state.operator = null;
            state.lastOperand = right;
            state.lastOperator = op;
            state.waitingForNext = true;
            render(true);
            return;
        }

        if (state.lastOperator !== null && state.lastOperand !== null) {
            const left = Number(state.current);
            const result = calculate(left, state.lastOperator, state.lastOperand);
            const formatted = formatResult(result);
            if (formatted === null) {
                setError();
                return;
            }
            expressionEl.textContent = `${left} ${state.lastOperator} ${state.lastOperand} =`;
            state.current = formatted;
            state.waitingForNext = true;
            render(true);
        }
    }

    function render(preserveExpression = false) {
        outputEl.textContent = state.current;

        if (!preserveExpression) {
            expressionEl.textContent =
                state.previous !== null && state.operator
                    ? `${state.previous} ${state.operator}`
                    : "";
        }

        operatorButtons.forEach((btn) => {
            btn.classList.toggle(
                "is-active",
                btn.dataset.operator === state.operator && state.waitingForNext
            );
        });
    }

    document.querySelector(".keypad").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;

        if (button.dataset.digit !== undefined) {
            inputDigit(button.dataset.digit);
        } else if (button.dataset.operator !== undefined) {
            chooseOperator(button.dataset.operator);
        } else {
            switch (button.dataset.action) {
                case "decimal":
                    inputDecimal();
                    break;
                case "clear":
                    clearAll();
                    break;
                case "backspace":
                    backspace();
                    break;
                case "toggle-sign":
                    toggleSign();
                    break;
                case "percent":
                    applyPercent();
                    break;
                case "equals":
                    evaluate();
                    break;
            }
        }
    });

    document.addEventListener("keydown", (event) => {
        const { key } = event;
        if (key >= "0" && key <= "9") {
            inputDigit(key);
        } else if (key === ".") {
            inputDecimal();
        } else if (key === "+" || key === "-") {
            chooseOperator(key);
        } else if (key === "*") {
            chooseOperator("×");
        } else if (key === "/") {
            event.preventDefault();
            chooseOperator("÷");
        } else if (key === "%") {
            applyPercent();
        } else if (key === "Enter" || key === "=") {
            event.preventDefault();
            evaluate();
        } else if (key === "Backspace") {
            backspace();
        } else if (key === "Escape" || key === "Delete") {
            clearAll();
        }
    });

    render();
})();
