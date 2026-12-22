import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly activityService: ActivityService,
  ) {}

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const token = await this.jwtService.signAsync({ sub: user.id, email: user.email, role: user.role });
    await this.activityService.log({
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'LOGIN',
      entityType: 'user',
      entityId: String(user.id),
      description: `${user.email} logged in`,
    });
    return { token, user: this.usersService.toPublic(user) };
  }

  async me(userId: number) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('User no longer exists');
    return this.usersService.toPublic(user);
  }

  async logout(user: AuthUser) {
    await this.activityService.log({
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'LOGOUT',
      entityType: 'user',
      entityId: String(user.id),
      description: `${user.email} logged out`,
    });
    return { success: true };
  }
}
