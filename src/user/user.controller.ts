import {Controller,Get,Param,UseGuards,} from '@nestjs/common';
import { UsersService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { Public } from '../auth/decorators/public.decorator';


@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ======================
  // Get current logged-in user
  // ======================
  @UseGuards(JwtAuthGuard) // 👈 THIS IS REQUIRED
 @Get('me')
getMe(@GetUser() user: { id: string }) {
  return this.usersService.findById(user.id);
}

  // ======================
  // Get user by ID (admin / internal use)
  // ======================
  @Public()
  @Get(':id')
  getUserById(@Param('id') id: string) {
    return this.usersService.findById(id);
    
    
  }
}
