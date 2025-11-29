import { IsString, IsOptional } from 'class-validator';

export class SearchBooksDto {
  @IsString()
  @IsOptional()
  query?: string;

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  author?: string;

  @IsString()
  @IsOptional()
  genre?: string;
}

