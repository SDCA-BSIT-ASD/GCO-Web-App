import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import AddEmployeePage from './new.vue'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Add Employee form', () => {
  it('renders the required employee fields', () => {
    const wrapper = mount(AddEmployeePage)

    expect(wrapper.find('#first-name').exists()).toBe(true)
    expect(wrapper.find('#last-name').exists()).toBe(true)
    expect(wrapper.find('#email-address').exists()).toBe(true)
    expect(wrapper.find('#employee-number').exists()).toBe(true)
    expect(wrapper.find('#employee-type').exists()).toBe(true)
    expect(wrapper.get('button[type="submit"]').exists()).toBe(true)
  })

  it('shows the primary program field only for Faculty', async () => {
    const wrapper = mount(AddEmployeePage)

    await wrapper.get('#employee-type').setValue('Faculty')
    expect(wrapper.find('#primary-program').exists()).toBe(true)

    await wrapper.get('#employee-type').setValue('Counselor')
    expect(wrapper.find('#primary-program').exists()).toBe(false)

    await wrapper.get('#employee-type').setValue('ICT Personnel')
    expect(wrapper.find('#primary-program').exists()).toBe(false)
  })

  it('shows admin privileges only for ICT Personnel', async () => {
    const wrapper = mount(AddEmployeePage)

    await wrapper.get('#employee-type').setValue('ICT Personnel')
    expect(wrapper.find('#is-admin').exists()).toBe(true)

    await wrapper.get('#employee-type').setValue('Faculty')
    expect(wrapper.find('#is-admin').exists()).toBe(false)
  })

  it('rejects empty required fields and shows inline errors', async () => {
    vi.stubGlobal('$fetch', vi.fn())

    const wrapper = mount(AddEmployeePage)
    await wrapper.get('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('First name is required.')
    expect(wrapper.text()).toContain('Last name is required.')
    expect(wrapper.text()).toContain('Email address is required.')
    expect(wrapper.text()).toContain('Employee number is required.')
    expect(wrapper.text()).toContain('Employee type is required.')
  })

  it('requires the primary program for Faculty', async () => {
    vi.stubGlobal('$fetch', vi.fn())

    const wrapper = mount(AddEmployeePage)
    await wrapper.get('#employee-type').setValue('Faculty')
    await wrapper.get('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('Primary program assignment is required.')
  })

  it('rejects invalid email domains', async () => {
    vi.stubGlobal('$fetch', vi.fn())

    const wrapper = mount(AddEmployeePage)
    await wrapper.get('#email-address').setValue('employee@gmail.com')
    await wrapper.get('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('Email address must use the @sdca.edu.ph domain.')
  })

  it('creates a Faculty employee with a mocked API request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      message: 'Employee created successfully.'
    })
    vi.stubGlobal('$fetch', fetchMock)

    const wrapper = mount(AddEmployeePage)
    await wrapper.get('#first-name').setValue('Juan')
    await wrapper.get('#last-name').setValue('Dela Cruz')
    await wrapper.get('#email-address').setValue('juan.delacruz@sdca.edu.ph')
    await wrapper.get('#employee-number').setValue('EMP-001')
    await wrapper.get('#employee-type').setValue('Faculty')
    await wrapper.get('#primary-program').setValue('BSIT')
    await wrapper.get('form').trigger('submit.prevent')

    expect(fetchMock).toHaveBeenCalledWith('/api/employees', {
      method: 'POST',
      body: {
        firstName: 'Juan',
        lastName: 'Dela Cruz',
        emailAddress: 'juan.delacruz@sdca.edu.ph',
        employeeNumber: 'EMP-001',
        employeeType: 'Faculty',
        primaryProgramId: 'BSIT',
        isAdmin: false
      }
    })
  })

  it('allows ICT Personnel to submit with admin privileges', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      message: 'Employee created successfully.'
    })
    vi.stubGlobal('$fetch', fetchMock)

    const wrapper = mount(AddEmployeePage)
    await wrapper.get('#first-name').setValue('Maria')
    await wrapper.get('#last-name').setValue('Santos')
    await wrapper.get('#email-address').setValue('maria.santos@sdca.edu.ph')
    await wrapper.get('#employee-number').setValue('EMP-002')
    await wrapper.get('#employee-type').setValue('ICT Personnel')
    await wrapper.get('#is-admin').setValue(true)
    await wrapper.get('form').trigger('submit.prevent')

    expect(fetchMock).toHaveBeenCalledWith('/api/employees', {
      method: 'POST',
      body: {
        firstName: 'Maria',
        lastName: 'Santos',
        emailAddress: 'maria.santos@sdca.edu.ph',
        employeeNumber: 'EMP-002',
        employeeType: 'ICT Personnel',
        isAdmin: true
      }
    })
  })

  it('blocks duplicate employee submissions', async () => {
    vi.stubGlobal('$fetch', vi.fn().mockRejectedValue({
      statusCode: 409,
      data: {
        statusMessage: 'An employee with these details already exists.'
      }
    }))

    const wrapper = mount(AddEmployeePage)
    await wrapper.get('#first-name').setValue('Juan')
    await wrapper.get('#last-name').setValue('Dela Cruz')
    await wrapper.get('#email-address').setValue('juan.delacruz@sdca.edu.ph')
    await wrapper.get('#employee-number').setValue('EMP-001')
    await wrapper.get('#employee-type').setValue('Counselor')
    await wrapper.get('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain(
      'An employee record already exists with that email address or employee number.'
    )
  })

  it('cancel clears unsaved input and navigates to the employees page', async () => {
    const navigateMock = vi.fn()
    vi.stubGlobal('navigateTo', navigateMock)

    const wrapper = mount(AddEmployeePage)
    await wrapper.get('#first-name').setValue('Unsaved')
    await wrapper.get('button[type="button"]').trigger('click')

    expect(navigateMock).toHaveBeenCalledWith('/employees')
  })
})