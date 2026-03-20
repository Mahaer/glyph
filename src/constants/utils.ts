export const returnDefaultGrid = (aspectRatio: number) => {
    if (aspectRatio > 1.1) {
        return { rows: 1, columns: 4 };
    } else if (aspectRatio < 0.9) {
        return { rows: 3, columns: 2 };
    } else {
        return { rows: 2, columns: 2 };
    }
}