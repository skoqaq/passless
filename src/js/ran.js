export function ranS(length) {
    return [...Array(length)]
        .map(i => (~~(Math.random(length) * 36)).toString(36))
        .join("");
}

export function ranN(minNum, maxNum) {
    return parseInt(Math.random() * (maxNum - minNum + 1) + minNum, 10)
}