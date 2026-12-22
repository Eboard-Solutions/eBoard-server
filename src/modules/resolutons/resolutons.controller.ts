import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
// import { ResolutonsService } from './resolutons.service';
// import { CreateResolutonDto } from './dto/create-resoluton.dto';
// import { UpdateResolutonDto } from './dto/update-resoluton.dto';

@Controller('resolutons')
export class ResolutonsController {
//   constructor(private readonly resolutonsService: ResolutonsService) {}

//   @Post()
//   create(@Body() createResolutonDto: CreateResolutonDto) {
//     return this.resolutonsService.create(createResolutonDto);
//   }

//   @Get()
//   findAll() {
//     return this.resolutonsService.findAll();
//   }

//   @Get(':id')
//   findOne(@Param('id') id: string) {
//     return this.resolutonsService.findOne(+id);
//   }

//   @Patch(':id')
//   update(@Param('id') id: string, @Body() updateResolutonDto: UpdateResolutonDto) {
//     return this.resolutonsService.update(+id, updateResolutonDto);
//   }

//   @Delete(':id')
//   remove(@Param('id') id: string) {
//     return this.resolutonsService.remove(+id);
//   }
}
