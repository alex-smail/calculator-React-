import { useState } from 'react';
import styles from './app.module.css';
import { checkId } from './utils/helpers';
import { numIdMapping, operatorIdMapping } from './utils/constants/app';

export const App = () => {
	const [operand1, setOperand1] = useState('');
	const [operator, setOperator] = useState('');
	const [operand2, setOperand2] = useState('');
	const [isResult, setIsResult] = useState(false);

	// массивы цифр и операторов
	const NUMS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
	const OPERATORS = ['/', 'x', '-', '+', '='];
	// вывод информации на экран
	const returnValue = `${operand1}${operator}${operand2}`;

	const calculateResult = () => {
		const num1 = parseFloat(operand1);
		const num2 = parseFloat(operand2);

		let result;
		switch (operator) {
			case '+':
				result = num1 + num2;
				break;
			case '-':
				result = num1 - num2;
				break;
			case 'x':
				result = num1 * num2;
				break;
			case '/':
				result = num2 !== 0 ? num1 / num2 : 'Error';
				break;
			default:
				result = '';
		}

		setOperand1(result.toString());
		setOperator('');
		setOperand2('');
		setIsResult(true);
	};

	const inputButton = (event) => {
		const currentElement = event.target.textContent;

		// eсли нажата кнопка "равно"
		if (currentElement === '=') {
			if (operand1 && operator && operand2) {
				calculateResult();
			}
			return;
		}
		// eсли нажата кнопка оператора
		if (OPERATORS.includes(currentElement)) {
			if (!operand1) return;
			setOperator(currentElement);
			setIsResult(false); // это не результат
			return;
		}
		// eсли нажата кнопка цифры
		if (NUMS.includes(currentElement)) {
			setIsResult(false); // это не результат
			if (!operator) {
				setOperand1((prev) => prev + currentElement);
			} else {
				setOperand2((prev) => prev + currentElement);
			}
		}
	};

	// генерим разметку
	const createElementToDOM = (element) => {
		// проверка цифры или операторы
		const isOperator = element.length < 10;
		const mappingID = isOperator ? operatorIdMapping : numIdMapping;
		// подставляем нужный класс в соответствии с кнопкой
		const styelsElement = isOperator
			? styles['calculator__element'] + ' ' + styles.orangeBtn
			: styles['calculator__element'];

		return element.map((operator) => {
			const id = checkId([operator], mappingID)[0];

			return (
				<div
					className={styelsElement}
					id={id}
					key={operator}
					onClick={inputButton}
				>
					{operator}
				</div>
			);
		});
	};

	const clearAC = () => {
		setOperand1('');
		setOperand2('');
		setOperator('');
		setIsResult(false);
	};

	const resultStyle = isResult
		? styles['calculator__info'] + ' ' + styles.result
		: styles['calculator__info'];

	const stylesWhiteBtn =
		styles['calculator__element'] + ' ' + styles.whiteBtn;

	return (
		<div className={styles.calculator} tabIndex="0">
			<div className={resultStyle}>{returnValue || '0'}</div>
			<div
				className={stylesWhiteBtn}
				id="clean"
				onClick={clearAC}
			>
				AC
			</div>
			<div className={stylesWhiteBtn} id="last-symbol">
				CE
			</div>
			<div className={stylesWhiteBtn} id="percent">
				%
			</div>
			<div className={styles['calculator__element']} id="comma">
				,
			</div>
			{createElementToDOM(OPERATORS)}
			{createElementToDOM(NUMS)}
		</div>
	);
};
