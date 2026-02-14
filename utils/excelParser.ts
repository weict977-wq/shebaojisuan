import * as XLSX from 'xlsx'
import { City, Salary } from '@/types'

/**
 * 标准化列名（去除空格、处理常见拼写错误）
 */
function normalizeColumnName(name: string): string {
  const trimmed = String(name || '').trim().toLowerCase()

  // 列名映射表（处理拼写错误和别名）
  const columnMap: Record<string, string> = {
    // cities 表
    'city_name': 'city_name',
    'cityname': 'city_name',
    'city_namte': 'city_name',
    '城市': 'city_name',
    '城市名': 'city_name',

    'year': 'year',
    '年份': 'year',

    'base_min': 'base_min',
    'basemin': 'base_min',
    '基数下限': 'base_min',
    '下限': 'base_min',

    'base_max': 'base_max',
    'basemax': 'base_max',
    '基数上限': 'base_max',
    '上限': 'base_max',

    'rate': 'rate',
    '比例': 'rate',
    '缴纳比例': 'rate',

    // salaries 表
    'employee_id': 'employee_id',
    'employeeid': 'employee_id',
    '工号': 'employee_id',
    '员工工号': 'employee_id',

    'employee_name': 'employee_name',
    'employeename': 'employee_name',
    '姓名': 'employee_name',
    '员工姓名': 'employee_name',

    'month': 'month',
    '月份': 'month',
    '年月': 'month',

    'salary_amount': 'salary_amount',
    'salaryamount': 'salary_amount',
    '工资': 'salary_amount',
    '工资金额': 'salary_amount',
    '金额': 'salary_amount',
  }

  return columnMap[trimmed] || trimmed
}

/**
 * 标准化行数据
 */
function normalizeRow(row: Record<string, unknown>, targetFields: string[]): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  Object.keys(row).forEach((key) => {
    const normalizedKey = normalizeColumnName(key)
    if (targetFields.includes(normalizedKey)) {
      result[normalizedKey] = row[key]
    }
  })

  return result
}

/**
 * 解析城市标准 Excel 文件
 */
export function parseCityExcel(file: File): Promise<City[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: 'binary' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet)

        const targetFields = ['city_name', 'year', 'base_min', 'base_max', 'rate']

        const cities: City[] = rawData.map((row) => {
          const normalized = normalizeRow(row, targetFields)
          return {
            city_name: String(normalized['city_name'] || ''),
            year: String(normalized['year'] || ''),
            base_min: Number(normalized['base_min']) || 0,
            base_max: Number(normalized['base_max']) || 0,
            rate: Number(normalized['rate']) || 0,
          }
        }).filter((city) => city.city_name && city.year)

        resolve(cities)
      } catch (error) {
        reject(new Error('Excel 解析失败，请检查文件格式'))
      }
    }

    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsBinaryString(file)
  })
}

/**
 * 解析员工工资 Excel 文件
 */
export function parseSalaryExcel(file: File): Promise<Salary[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: 'binary' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet)

        const targetFields = ['employee_id', 'employee_name', 'month', 'salary_amount']

        const salaries: Salary[] = rawData.map((row) => {
          const normalized = normalizeRow(row, targetFields)
          return {
            employee_id: String(normalized['employee_id'] || ''),
            employee_name: String(normalized['employee_name'] || ''),
            month: String(normalized['month'] || ''),
            salary_amount: Number(normalized['salary_amount']) || 0,
          }
        }).filter((salary) => salary.employee_name && salary.month)

        resolve(salaries)
      } catch (error) {
        reject(new Error('Excel 解析失败，请检查文件格式'))
      }
    }

    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsBinaryString(file)
  })
}
