import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CreateScenarioDto } from './dto/create-scenario.dto.js';
import { UpdateScenarioDto } from './dto/update-scenario.dto.js';
import { ScenariosService } from './scenarios.service.js';

@Controller('scenarios')
export class ScenariosController {
    constructor(private readonly scenariosService: ScenariosService) {}

    @Post()
    create(@Body() dto: CreateScenarioDto) {
        return this.scenariosService.create(dto);
    }

    @Get()
    findAll() {
        return this.scenariosService.findAll();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.scenariosService.findOne(id);
    } 

    @Patch(':id')
    update(@Param('id') id: string, @Body() dto: UpdateScenarioDto) {
        return this.scenariosService.update(id, dto);
    }

    @Delete(':id')
    @HttpCode(204)
    remove(@Param('id') id: string) {
        return this.scenariosService.remove(id);
    }
}