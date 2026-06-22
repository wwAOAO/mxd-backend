import { Request } from 'express';
import { AuthUser } from '../../../account/interface/auth-user.interface';

export interface AuthRequest extends Request {
    user?: AuthUser;
}
