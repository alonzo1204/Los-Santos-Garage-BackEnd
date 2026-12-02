
import { AppError } from '../../../shared/errors/app-error';

export class ProductServiceError extends AppError {
    constructor(
        statusCode: number,
        code: string,
        message: string
    ) {
        super(statusCode, message, code);

        this.name = 'ProductServiceError';

        Object.setPrototypeOf(
            this,
            new.target.prototype
        );
    }
}
