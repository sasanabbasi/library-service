import { UserRepository } from '../repositories/user.repository';
import { User } from '@library-service/common';

export class UserService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  async getUserById(id: string): Promise<User | null> {
    return this.userRepository.findById(id);
  }

  async getUserByIdWithDependencies(id: string): Promise<User | null> {
    return this.userRepository.getByIdWithDependencies(id);
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  async getAllUsers(): Promise<User[]> {
    return this.userRepository.findMany(undefined, { createdAt: 'desc' });
  }

  async createUser(data: { email: string; firstName: string; lastName: string }): Promise<User> {
    return this.userRepository.create(data);
  }

  async updateUser(
    id: string,
    data: {
      email?: string;
      firstName?: string;
      lastName?: string;
    }
  ): Promise<User> {
    return this.userRepository.update(id, data);
  }

  async deleteUser(id: string): Promise<void> {
    return this.userRepository.delete(id);
  }
}
