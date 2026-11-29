import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Dass21HistoryPage from './dass21.vue'

const records = [
  {
    id: 'record-1',
    submittedAt: '2026-10-15T08:30:00.000Z',
    depressionSeverity: 'Moderate',
    anxietySeverity: 'Mild',
    stressSeverity: 'Normal'
  }
]

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value))
}

describe('DASS-21 assessment history (mock unit tests)', () => {
  beforeEach(() => {
    vi.stubGlobal('useFetch', () => ({
      data: ref(records),
      pending: ref(false),
      error: ref(null)
    }))

    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue(records[0]))

    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function () {
      this.setAttribute('open', '')
    })

    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function () {
      this.removeAttribute('open')
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('renders the submission date and all three severity labels', () => {
    const wrapper = mount(Dass21HistoryPage)

    expect(wrapper.text()).toContain(formatDate(records[0].submittedAt))
    expect(wrapper.text()).toContain('Depression')
    expect(wrapper.text()).toContain('Moderate')
    expect(wrapper.text()).toContain('Anxiety')
    expect(wrapper.text()).toContain('Mild')
    expect(wrapper.text()).toContain('Stress')
    expect(wrapper.text()).toContain('Normal')
  })

  it('opens the detail modal with the selected record', async () => {
    const wrapper = mount(Dass21HistoryPage)

    await wrapper.find('main button').trigger('click')

    expect($fetch).toHaveBeenCalledWith(
      '/api/students/me/assessments/dass21/record-1'
    )
    expect(wrapper.find('dialog').attributes('open')).toBeDefined()
    expect(wrapper.find('dialog').text()).toContain(formatDate(records[0].submittedAt))
    expect(wrapper.find('dialog').text()).toContain('Moderate')
    expect(wrapper.find('dialog').text()).toContain('Mild')
    expect(wrapper.find('dialog').text()).toContain('Normal')
  })

  it('closes the detail modal using the close control', async () => {
    const wrapper = mount(Dass21HistoryPage)

    await wrapper.find('main button').trigger('click')
    await wrapper.find('dialog button[aria-label="Close"]').trigger('click')

    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
  })

  it('closes the detail modal when the backdrop is clicked', async () => {
    const wrapper = mount(Dass21HistoryPage)

    await wrapper.find('main button').trigger('click')
    await wrapper.find('.modal-backdrop').trigger('click')

    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
  })

  it('shows an empty state when the API returns no records', () => {
    vi.stubGlobal('useFetch', () => ({
      data: ref([]),
      pending: ref(false),
      error: ref(null)
    }))

    const wrapper = mount(Dass21HistoryPage)

    expect(wrapper.text()).toContain('No prior submissions found.')
  })

  it('does not render edit or delete controls', () => {
    const wrapper = mount(Dass21HistoryPage)

    const actionButtons = wrapper.findAll('button')
    expect(actionButtons.some(button => /edit|delete/i.test(button.text()))).toBe(false)
  })
})