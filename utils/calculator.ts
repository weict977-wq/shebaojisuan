import { supabase } from '@/lib/supabase'
import { Salary, City, Result } from '@/types'

export interface CalculateParams {
  cityName: string
  year: string
}

export interface CalculateResult {
  success: boolean
  message: string
  count?: number
}

/**
 * 核心计算函数
 * 1. 从 salaries 表读取所有工资数据
 * 2. 按员工姓名分组，计算年度月平均工资
 * 3. 从 cities 表获取指定城市和年份的基数和比例
 * 4. 确定最终缴费基数
 * 5. 计算公司应缴纳金额
 * 6. 存入 results 表
 */
export async function calculateAndStore(params: CalculateParams): Promise<CalculateResult> {
  const { cityName, year } = params

  try {
    // 步骤1: 获取城市标准
    const { data: cityData, error: cityError } = await supabase
      .from('cities')
      .select('*')
      .eq('city_name', cityName)
      .eq('year', year)
      .single()

    if (cityError || !cityData) {
      return {
        success: false,
        message: `未找到 ${cityName} 城市 ${year} 年的社保标准，请先上传城市标准数据`,
      }
    }

    const city: City = cityData

    // 步骤2: 获取所有员工工资数据
    const { data: salaryData, error: salaryError } = await supabase
      .from('salaries')
      .select('*')

    if (salaryError) {
      return {
        success: false,
        message: '获取员工工资数据失败',
      }
    }

    if (!salaryData || salaryData.length === 0) {
      return {
        success: false,
        message: '员工工资数据为空，请先上传工资数据',
      }
    }

    // 步骤3: 按员工姓名分组，计算月平均工资
    const employeeMap = new Map<string, number[]>()

    salaryData.forEach((item: Salary) => {
      const name = item.employee_name
      if (!employeeMap.has(name)) {
        employeeMap.set(name, [])
      }
      employeeMap.get(name)!.push(item.salary_amount)
    })

    // 步骤4 & 5: 计算每位员工的结果
    const results: Result[] = []

    employeeMap.forEach((salaries, employeeName) => {
      // 计算月平均工资
      const avgSalary = salaries.reduce((sum, s) => sum + s, 0) / salaries.length

      // 确定缴费基数
      let contributionBase: number
      if (avgSalary < city.base_min) {
        contributionBase = city.base_min
      } else if (avgSalary > city.base_max) {
        contributionBase = city.base_max
      } else {
        contributionBase = avgSalary
      }

      // 计算公司应缴金额
      const companyFee = contributionBase * city.rate

      results.push({
        employee_name: employeeName,
        avg_salary: Math.round(avgSalary * 100) / 100,
        contribution_base: Math.round(contributionBase * 100) / 100,
        company_fee: Math.round(companyFee * 100) / 100,
      })
    })

    // 步骤6: 先清空旧数据，再插入新数据
    const { error: deleteError } = await supabase.from('results').delete().neq('id', 0)

    if (deleteError) {
      return {
        success: false,
        message: '清空旧数据失败',
      }
    }

    const { error: insertError } = await supabase.from('results').insert(results)

    if (insertError) {
      return {
        success: false,
        message: '存储计算结果失败',
      }
    }

    return {
      success: true,
      message: `计算完成，共处理 ${results.length} 名员工`,
      count: results.length,
    }
  } catch (error) {
    return {
      success: false,
      message: '计算过程中发生错误',
    }
  }
}
