'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { parseCityExcel, parseSalaryExcel } from '@/utils/excelParser'
import { calculateAndStore } from '@/utils/calculator'
import { City } from '@/types'

export default function UploadPage() {
  const [cities, setCities] = useState<City[]>([])
  const [selectedCity, setSelectedCity] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [availableYears, setAvailableYears] = useState<string[]>([])

  const [status, setStatus] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // 加载城市列表
  useEffect(() => {
    loadCities()
  }, [])

  // 当选择城市后，更新年份选项
  useEffect(() => {
    if (selectedCity) {
      const years = cities
        .filter((c) => c.city_name === selectedCity)
        .map((c) => c.year)
      const uniqueYears = Array.from(new Set(years))
      setAvailableYears(uniqueYears)
      if (uniqueYears.length > 0) {
        setSelectedYear(uniqueYears[0])
      }
    }
  }, [selectedCity, cities])

  const loadCities = async () => {
    const { data } = await supabase.from('cities').select('*')
    if (data) {
      setCities(data)
      // 获取唯一城市名
      const uniqueCities = Array.from(new Set(data.map((c: City) => c.city_name)))
      if (uniqueCities.length > 0) {
        setSelectedCity(uniqueCities[0])
      }
    }
  }

  // 上传城市标准
  const handleCityUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsLoading(true)
    setStatus('正在解析城市标准文件...')

    try {
      const citiesData = await parseCityExcel(file)
      setStatus(`解析完成，共 ${citiesData.length} 条记录，正在写入数据库...`)

      // 先清空旧数据再插入
      await supabase.from('cities').delete().neq('id', 0)
      const { error } = await supabase.from('cities').insert(citiesData)

      if (error) {
        setStatus(`上传失败: ${error.message}`)
      } else {
        setStatus(`城市标准上传成功！共导入 ${citiesData.length} 条记录`)
        await loadCities() // 刷新城市列表
      }
    } catch (err) {
      setStatus(`解析失败: ${err instanceof Error ? err.message : '未知错误'}`)
    }

    setIsLoading(false)
    e.target.value = '' // 重置 input
  }

  // 上传员工工资
  const handleSalaryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsLoading(true)
    setStatus('正在解析员工工资文件...')

    try {
      const salaries = await parseSalaryExcel(file)
      setStatus(`解析完成，共 ${salaries.length} 条记录，正在写入数据库...`)

      // 先清空旧数据再插入
      await supabase.from('salaries').delete().neq('id', 0)
      const { error } = await supabase.from('salaries').insert(salaries)

      if (error) {
        setStatus(`上传失败: ${error.message}`)
      } else {
        setStatus(`员工工资上传成功！共导入 ${salaries.length} 条记录`)
      }
    } catch (err) {
      setStatus(`解析失败: ${err instanceof Error ? err.message : '未知错误'}`)
    }

    setIsLoading(false)
    e.target.value = '' // 重置 input
  }

  // 执行计算
  const handleCalculate = async () => {
    if (!selectedCity) {
      setStatus('请先选择城市')
      return
    }

    if (!selectedYear) {
      setStatus('请先选择年份')
      return
    }

    setIsLoading(true)
    setStatus(`正在计算 ${selectedCity} ${selectedYear} 年的数据...`)

    const result = await calculateAndStore({
      cityName: selectedCity,
      year: selectedYear,
    })

    setStatus(result.message)
    setIsLoading(false)
  }

  const hasCityData = cities.length > 0

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto">
        {/* 返回首页 */}
        <Link
          href="/"
          className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-6"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          返回首页
        </Link>

        <h1 className="text-2xl font-bold text-gray-800 mb-8">数据上传</h1>

        {/* 步骤1: 上传数据 */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            步骤 1: 上传数据文件
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                上传城市标准 (Excel)
              </label>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleCityUpload}
                disabled={isLoading}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                上传员工工资 (Excel)
              </label>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleSalaryUpload}
                disabled={isLoading}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
              />
            </div>
          </div>
        </div>

        {/* 步骤2: 执行计算 */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            步骤 2: 执行计算
          </h2>

          {!hasCityData && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-4">
              请先上传城市标准数据，然后才能选择城市和年份进行计算。
            </div>
          )}

          {/* 城市选择 */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                选择城市
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                disabled={!hasCityData}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">请选择城市</option>
                {Array.from(new Set(cities.map((c) => c.city_name))).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                选择年份
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                disabled={!hasCityData || !selectedCity}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">请选择年份</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 执行计算按钮 */}
          <button
            onClick={handleCalculate}
            disabled={isLoading || !hasCityData}
            className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? '处理中...' : '执行计算并存储结果'}
          </button>

          {/* 状态提示 */}
          {status && (
            <div
              className={`mt-4 p-4 rounded-lg ${
                status.includes('成功')
                  ? 'bg-green-50 text-green-800'
                  : status.includes('失败') || status.includes('错误')
                  ? 'bg-red-50 text-red-800'
                  : 'bg-gray-50 text-gray-800'
              }`}
            >
              {status}
            </div>
          )}
        </div>

        {/* Excel 格式说明 */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Excel 文件格式要求</h2>

          <div className="space-y-4 text-sm text-gray-600">
            <div>
              <p className="font-medium text-gray-700">城市标准 Excel 列名：</p>
              <code className="bg-gray-100 px-2 py-1 rounded">
                city_name, year, base_min, base_max, rate
              </code>
            </div>

            <div>
              <p className="font-medium text-gray-700">员工工资 Excel 列名：</p>
              <code className="bg-gray-100 px-2 py-1 rounded">
                employee_id, employee_name, month, salary_amount
              </code>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
